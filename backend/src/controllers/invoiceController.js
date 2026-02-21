const { Op, fn, col, literal } = require('sequelize');
const { sequelize } = require('../config/database');
const {
  Invoice, InvoiceItem, Client, Payment,
  Installment, BusinessProfile, User, ReminderLog, Notification,
} = require('../models');
const emailService = require('../services/emailService');
const pdfService = require('../services/pdfService');
const paymentService = require('../services/paymentService');
const { AppError } = require('../middleware/errorHandler');

const generateInvoiceNumber = async (userId) => {
  const business = await BusinessProfile.findOne({ where: { user_id: userId } });
  const prefix = business?.invoice_prefix || 'INV';
  const counter = business?.invoice_counter || 1;
  const number = `${prefix}-${new Date().getFullYear()}-${String(counter).padStart(4, '0')}`;

  await business.increment('invoice_counter');
  return number;
};

const recalculateInvoice = async (invoiceId) => {
  const items = await InvoiceItem.findAll({ where: { invoice_id: invoiceId } });
  const invoice = await Invoice.findByPk(invoiceId);

  const subtotal = items.reduce((sum, item) => sum + parseFloat(item.total), 0);

  let discountAmount = 0;
  if (invoice.discount_value > 0) {
    discountAmount = invoice.discount_type === 'percentage'
      ? (subtotal * invoice.discount_value) / 100
      : invoice.discount_value;
  }

  const afterDiscount = subtotal - discountAmount;
  const vatAmount = invoice.vat_rate > 0 ? (afterDiscount * invoice.vat_rate) / 100 : 0;
  const lateFee = parseFloat(invoice.late_fee_amount || 0);
  const total = afterDiscount + vatAmount + lateFee;
  const balanceDue = total - parseFloat(invoice.amount_paid || 0);

  await invoice.update({ subtotal, discount_amount: discountAmount, vat_amount: vatAmount, total, balance_due: balanceDue });
  return invoice;
};

exports.getAll = async (req, res) => {
  const { page = 1, limit = 20, status, client_id, search, sort = 'created_at', order = 'DESC',
    date_from, date_to } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const where = { user_id: req.userId };
  if (status) where.status = status;
  if (client_id) where.client_id = client_id;
  if (search) where.invoice_number = { [Op.like]: `%${search}%` };
  if (date_from || date_to) {
    where.issue_date = {};
    if (date_from) where.issue_date[Op.gte] = date_from;
    if (date_to) where.issue_date[Op.lte] = date_to;
  }

  const { count, rows } = await Invoice.findAndCountAll({
    where,
    include: [{ model: Client, as: 'client', attributes: ['id', 'name', 'email', 'phone'] }],
    limit: parseInt(limit),
    offset,
    order: [[sort, order]],
  });

  res.json({
    success: true,
    data: rows,
    meta: { total: count, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(count / limit) },
  });
};

exports.getOne = async (req, res) => {
  const invoice = await Invoice.findOne({
    where: { id: req.params.id, user_id: req.userId },
    include: [
      { model: Client, as: 'client' },
      { model: InvoiceItem, as: 'items', order: [['sort_order', 'ASC']] },
      { model: Payment, as: 'payments', where: { status: 'success' }, required: false },
      { model: Installment, as: 'installments', required: false },
    ],
  });
  if (!invoice) throw new AppError('Invoice not found', 404);
  res.json({ success: true, data: invoice });
};

exports.getPublic = async (req, res) => {
  const invoice = await Invoice.findOne({
    where: { public_token: req.params.token },
    include: [
      { model: Client, as: 'client', attributes: ['id', 'name', 'email', 'phone', 'company'] },
      { model: InvoiceItem, as: 'items', order: [['sort_order', 'ASC']] },
      { model: User, as: 'user', include: [{ association: 'businessProfile' }] },
    ],
  });

  if (!invoice) throw new AppError('Invoice not found', 404);

  // Mark as viewed
  if (invoice.status === 'sent') {
    await invoice.update({ status: 'viewed', viewed_at: new Date() });

    // Notify owner
    await Notification.create({
      user_id: invoice.user_id,
      type: 'invoice_viewed',
      title: 'Invoice Viewed',
      message: `${invoice.client?.name || 'Client'} viewed Invoice #${invoice.invoice_number}`,
      data: { invoice_id: invoice.id },
    });
  }

  res.json({ success: true, data: invoice });
};

exports.create = async (req, res) => {
  const {
    client_id, issue_date, due_date, items, discount_type, discount_value,
    vat_rate, notes, terms, is_recurring, recurring_frequency, recurring_end_date,
    installments_enabled, currency,
  } = req.body;

  // Verify client belongs to user
  const client = await Client.findOne({ where: { id: client_id, user_id: req.userId } });
  if (!client) throw new AppError('Client not found', 404);

  const business = await BusinessProfile.findOne({ where: { user_id: req.userId } });
  const invoiceNumber = await generateInvoiceNumber(req.userId);

  const invoice = await Invoice.create({
    user_id: req.userId,
    client_id,
    invoice_number: invoiceNumber,
    issue_date: issue_date || new Date(),
    due_date,
    discount_type,
    discount_value: discount_value || 0,
    vat_rate: vat_rate || (business?.vat_enabled ? business.vat_rate : 0),
    notes,
    terms: terms || business?.invoice_terms,
    is_recurring: is_recurring || false,
    recurring_frequency,
    recurring_end_date,
    installments_enabled: installments_enabled || false,
    currency: currency || business?.currency || 'NGN',
    status: 'draft',
  });

  // Create items
  if (items && items.length > 0) {
    const invoiceItems = items.map((item, idx) => ({
      invoice_id: invoice.id,
      description: item.description,
      quantity: item.quantity || 1,
      unit_price: item.unit_price,
      unit: item.unit || 'unit',
      total: (parseFloat(item.quantity) || 1) * parseFloat(item.unit_price),
      sort_order: idx,
    }));
    await InvoiceItem.bulkCreate(invoiceItems);
  }

  const finalInvoice = await recalculateInvoice(invoice.id);

  // Update client totals
  await client.update({
    total_invoiced: parseFloat(client.total_invoiced) + parseFloat(finalInvoice.total),
    outstanding_balance: parseFloat(client.outstanding_balance) + parseFloat(finalInvoice.total),
  });

  const fullInvoice = await Invoice.findByPk(invoice.id, {
    include: [{ model: InvoiceItem, as: 'items' }, { model: Client, as: 'client' }],
  });

  res.status(201).json({ success: true, message: 'Invoice created', data: fullInvoice });
};

exports.update = async (req, res) => {
  const invoice = await Invoice.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!invoice) throw new AppError('Invoice not found', 404);
  if (['paid', 'cancelled'].includes(invoice.status)) {
    throw new AppError('Cannot edit a paid or cancelled invoice', 400);
  }

  const { issue_date, due_date, discount_type, discount_value, vat_rate,
    notes, terms, items, is_recurring, recurring_frequency, currency } = req.body;

  await invoice.update({
    issue_date, due_date, discount_type, discount_value, vat_rate, notes, terms,
    is_recurring, recurring_frequency, currency,
  });

  if (items) {
    await InvoiceItem.destroy({ where: { invoice_id: invoice.id } });
    const invoiceItems = items.map((item, idx) => ({
      invoice_id: invoice.id,
      description: item.description,
      quantity: item.quantity || 1,
      unit_price: item.unit_price,
      unit: item.unit || 'unit',
      total: (parseFloat(item.quantity) || 1) * parseFloat(item.unit_price),
      sort_order: idx,
    }));
    await InvoiceItem.bulkCreate(invoiceItems);
  }

  await recalculateInvoice(invoice.id);

  const updated = await Invoice.findByPk(invoice.id, {
    include: [{ model: InvoiceItem, as: 'items' }, { model: Client, as: 'client' }],
  });

  res.json({ success: true, message: 'Invoice updated', data: updated });
};

exports.delete = async (req, res) => {
  const invoice = await Invoice.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!invoice) throw new AppError('Invoice not found', 404);
  if (['paid', 'partially_paid'].includes(invoice.status)) {
    throw new AppError('Cannot delete a paid invoice', 400);
  }
  await invoice.destroy();
  res.json({ success: true, message: 'Invoice deleted' });
};

exports.send = async (req, res) => {
  const invoice = await Invoice.findOne({
    where: { id: req.params.id, user_id: req.userId },
    include: [
      { model: Client, as: 'client' },
      { model: InvoiceItem, as: 'items' },
      { model: User, as: 'user', include: [{ association: 'businessProfile' }] },
    ],
  });
  if (!invoice) throw new AppError('Invoice not found', 404);
  if (invoice.status === 'paid') throw new AppError('Invoice is already paid', 400);

  const business = invoice.user?.businessProfile;

  // Generate PDF
  const pdfBuffer = await pdfService.generateInvoicePDF(invoice, invoice.items, invoice.client, business);

  // Send email
  if (invoice.client?.email) {
    await emailService.sendInvoice({
      to: invoice.client.email,
      clientName: invoice.client.name,
      invoice,
      businessProfile: business,
      pdfBuffer,
    });
  }

  await invoice.update({ status: 'sent', sent_at: new Date() });

  res.json({ success: true, message: 'Invoice sent successfully', data: invoice });
};

exports.downloadPdf = async (req, res) => {
  const invoice = await Invoice.findOne({
    where: { id: req.params.id, user_id: req.userId },
    include: [
      { model: Client, as: 'client' },
      { model: InvoiceItem, as: 'items' },
      { model: User, as: 'user', include: [{ association: 'businessProfile' }] },
    ],
  });
  if (!invoice) throw new AppError('Invoice not found', 404);

  const business = invoice.user?.businessProfile;
  const pdfBuffer = await pdfService.generateInvoicePDF(invoice, invoice.items, invoice.client, business);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=invoice-${invoice.invoice_number}.pdf`);
  res.send(pdfBuffer);
};

exports.generatePaymentLink = async (req, res) => {
  const { provider = 'paystack' } = req.body;
  const invoice = await Invoice.findOne({
    where: { id: req.params.id, user_id: req.userId },
    include: [{ model: Client, as: 'client' }],
  });
  if (!invoice) throw new AppError('Invoice not found', 404);
  if (invoice.status === 'paid') throw new AppError('Invoice is already paid', 400);

  const reference = paymentService.generateReference('SI');
  const callbackUrl = `${process.env.FRONTEND_URL}/payment/verify?ref=${reference}&provider=${provider}`;

  let result;
  if (provider === 'paystack') {
    result = await paymentService.paystackInitialize({
      email: invoice.client?.email,
      amount: parseFloat(invoice.balance_due),
      reference,
      callbackUrl,
      metadata: { invoice_id: invoice.id, invoice_number: invoice.invoice_number },
    });
  } else if (provider === 'flutterwave') {
    result = await paymentService.flutterwaveInitialize({
      email: invoice.client?.email,
      amount: parseFloat(invoice.balance_due),
      reference,
      redirectUrl: callbackUrl,
      customer: { name: invoice.client?.name, phone: invoice.client?.phone },
      metadata: { invoice_id: invoice.id },
    });
  }

  if (!result?.success) throw new AppError(result?.error || 'Failed to generate payment link', 400);

  const paymentLink = result.data?.authorization_url || result.data?.link;
  await invoice.update({ payment_link: paymentLink, payment_reference: reference, payment_provider: provider });

  res.json({ success: true, data: { payment_link: paymentLink, reference } });
};

exports.markPaid = async (req, res) => {
  const { amount, payment_date, notes, proof } = req.body;
  const invoice = await Invoice.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!invoice) throw new AppError('Invoice not found', 404);

  const paidAmount = parseFloat(amount) || parseFloat(invoice.balance_due);
  const newAmountPaid = parseFloat(invoice.amount_paid) + paidAmount;
  const newBalance = parseFloat(invoice.total) - newAmountPaid;
  const newStatus = newBalance <= 0 ? 'paid' : 'partially_paid';

  await Payment.create({
    invoice_id: invoice.id,
    user_id: req.userId,
    client_id: invoice.client_id,
    amount: paidAmount,
    currency: invoice.currency,
    provider: 'bank_transfer',
    status: 'success',
    payment_type: newBalance <= 0 ? 'full' : 'partial',
    payment_date: payment_date || new Date(),
    notes,
    is_manual: true,
    proof_of_payment: req.file?.path || proof,
  });

  await invoice.update({
    amount_paid: newAmountPaid,
    balance_due: Math.max(0, newBalance),
    status: newStatus,
    paid_at: newStatus === 'paid' ? new Date() : invoice.paid_at,
    bank_reconciled: true,
  });

  // Update client stats
  await Client.increment('total_paid', { by: paidAmount, where: { id: invoice.client_id } });
  await Client.decrement('outstanding_balance', { by: paidAmount, where: { id: invoice.client_id } });

  // Notify
  await Notification.create({
    user_id: req.userId,
    type: 'payment_received',
    title: 'Payment Received',
    message: `Payment of ₦${paidAmount.toLocaleString()} received for Invoice #${invoice.invoice_number}`,
    data: { invoice_id: invoice.id, amount: paidAmount },
  });

  res.json({ success: true, message: 'Invoice marked as paid', data: await Invoice.findByPk(invoice.id) });
};

exports.duplicate = async (req, res) => {
  const original = await Invoice.findOne({
    where: { id: req.params.id, user_id: req.userId },
    include: [{ model: InvoiceItem, as: 'items' }],
  });
  if (!original) throw new AppError('Invoice not found', 404);

  const invoiceNumber = await generateInvoiceNumber(req.userId);
  const newInvoice = await Invoice.create({
    user_id: req.userId,
    client_id: original.client_id,
    invoice_number: invoiceNumber,
    issue_date: new Date(),
    due_date: original.due_date,
    discount_type: original.discount_type,
    discount_value: original.discount_value,
    vat_rate: original.vat_rate,
    notes: original.notes,
    terms: original.terms,
    currency: original.currency,
    status: 'draft',
  });

  const items = original.items.map(item => ({
    invoice_id: newInvoice.id,
    description: item.description,
    quantity: item.quantity,
    unit_price: item.unit_price,
    unit: item.unit,
    total: item.total,
    sort_order: item.sort_order,
  }));
  await InvoiceItem.bulkCreate(items);
  await recalculateInvoice(newInvoice.id);

  res.status(201).json({ success: true, message: 'Invoice duplicated', data: newInvoice });
};
