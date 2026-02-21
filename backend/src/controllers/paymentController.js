const { Op, fn, col, literal } = require('sequelize');
const { sequelize } = require('../config/database');
const { Invoice, Payment, Client, Expense, Notification, InvoiceItem } = require('../models');
const paymentService = require('../services/paymentService');
const emailService = require('../services/emailService');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

exports.paystackWebhook = async (req, res) => {
  const signature = req.headers['x-paystack-signature'];
  if (!paymentService.verifyPaystackWebhook(req.body, signature)) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
  }

  res.status(200).json({ received: true }); // Acknowledge immediately

  const { event, data } = req.body;
  try {
    if (event === 'charge.success') {
      await processSuccessfulPayment({
        reference: data.reference,
        amount: data.amount / 100, // convert from kobo
        provider: 'paystack',
        transactionId: data.id,
        webhookData: data,
      });
    } else if (event === 'subscription.disable') {
      await handleSubscriptionCancelled(data, 'paystack');
    } else if (event === 'invoice.payment_failed') {
      logger.warn('Paystack payment failed:', data);
    }
  } catch (error) {
    logger.error('Paystack webhook processing error:', error);
  }
};

exports.flutterwaveWebhook = async (req, res) => {
  const signature = req.headers['verif-hash'];
  if (signature !== process.env.FLUTTERWAVE_WEBHOOK_SECRET) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
  }

  res.status(200).json({ received: true });

  const { event, data } = req.body;
  try {
    if (event === 'charge.completed' && data.status === 'successful') {
      await processSuccessfulPayment({
        reference: data.tx_ref,
        amount: data.amount,
        provider: 'flutterwave',
        transactionId: data.id,
        webhookData: data,
      });
    }
  } catch (error) {
    logger.error('Flutterwave webhook processing error:', error);
  }
};

const processSuccessfulPayment = async ({ reference, amount, provider, transactionId, webhookData }) => {
  const invoice = await Invoice.findOne({
    where: { payment_reference: reference },
    include: [{ model: Client, as: 'client' }],
  });

  if (!invoice) {
    logger.warn(`Invoice not found for reference: ${reference}`);
    return;
  }

  // Check for duplicate payment
  const existing = await Payment.findOne({ where: { provider_reference: reference } });
  if (existing) {
    logger.info(`Duplicate payment ignored: ${reference}`);
    return;
  }

  const newAmountPaid = parseFloat(invoice.amount_paid) + parseFloat(amount);
  const newBalance = Math.max(0, parseFloat(invoice.total) - newAmountPaid);
  const newStatus = newBalance <= 0 ? 'paid' : 'partially_paid';

  const payment = await Payment.create({
    invoice_id: invoice.id,
    user_id: invoice.user_id,
    client_id: invoice.client_id,
    amount,
    currency: invoice.currency || 'NGN',
    provider,
    provider_reference: reference,
    provider_transaction_id: transactionId?.toString(),
    status: 'success',
    payment_type: newBalance <= 0 ? 'full' : 'partial',
    payment_date: new Date(),
    webhook_data: webhookData,
  });

  await invoice.update({
    amount_paid: newAmountPaid,
    balance_due: newBalance,
    status: newStatus,
    paid_at: newStatus === 'paid' ? new Date() : invoice.paid_at,
    bank_reconciled: true,
  });

  // Update client stats
  await Client.increment('total_paid', { by: amount, where: { id: invoice.client_id } });
  await Client.decrement('outstanding_balance', { by: amount, where: { id: invoice.client_id } });

  // Send receipt email
  if (invoice.client?.email) {
    const business = await require('../models').BusinessProfile.findOne({ where: { user_id: invoice.user_id } });
    await emailService.sendPaymentReceipt({
      to: invoice.client.email,
      clientName: invoice.client.name,
      payment,
      invoice: await Invoice.findByPk(invoice.id),
      businessProfile: business,
    });
  }

  // Create notification
  await Notification.create({
    user_id: invoice.user_id,
    type: 'payment_received',
    title: `Payment Received – ₦${parseFloat(amount).toLocaleString()}`,
    message: `Payment received for Invoice #${invoice.invoice_number} via ${provider}`,
    data: { invoice_id: invoice.id, amount, provider, reference },
  });

  logger.info(`Payment processed: ${reference} - ₦${amount} for invoice ${invoice.invoice_number}`);
};

const handleSubscriptionCancelled = async (data, provider) => {
  const { Subscription } = require('../models');
  const sub = await Subscription.findOne({ where: { paystack_subscription_code: data.subscription_code } });
  if (sub) {
    await sub.update({ status: 'cancelled', cancelled_at: new Date() });
  }
};

exports.verifyPayment = async (req, res) => {
  const { reference, provider = 'paystack' } = req.query;
  if (!reference) throw new AppError('Payment reference required', 400);

  let verifyResult;
  if (provider === 'paystack') {
    verifyResult = await paymentService.paystackVerify(reference);
  } else if (provider === 'flutterwave') {
    verifyResult = await paymentService.flutterwaveVerify(reference);
  }

  if (!verifyResult?.success) throw new AppError('Payment verification failed', 400);

  const invoice = await Invoice.findOne({ where: { payment_reference: reference } });

  res.json({
    success: true,
    data: {
      status: verifyResult.data?.status,
      amount: verifyResult.data?.amount,
      reference,
      invoice: invoice ? { id: invoice.id, invoice_number: invoice.invoice_number, status: invoice.status } : null,
    },
  });
};

exports.getAll = async (req, res) => {
  const { page = 1, limit = 20, invoice_id, client_id, provider, status } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const where = { user_id: req.userId };
  if (invoice_id) where.invoice_id = invoice_id;
  if (client_id) where.client_id = client_id;
  if (provider) where.provider = provider;
  if (status) where.status = status;

  const { count, rows } = await Payment.findAndCountAll({
    where,
    include: [
      { model: Invoice, as: 'invoice', attributes: ['id', 'invoice_number'] },
      { model: Client, as: 'client', attributes: ['id', 'name', 'email'] },
    ],
    limit: parseInt(limit),
    offset,
    order: [['payment_date', 'DESC']],
  });

  res.json({
    success: true,
    data: rows,
    meta: { total: count, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(count / limit) },
  });
};

exports.getInstallments = async (req, res) => {
  const { Installment } = require('../models');
  const invoice = await Invoice.findOne({ where: { id: req.params.invoiceId, user_id: req.userId } });
  if (!invoice) throw new AppError('Invoice not found', 404);

  const installments = await Installment.findAll({
    where: { invoice_id: invoice.id },
    order: [['installment_number', 'ASC']],
  });

  res.json({ success: true, data: installments });
};

exports.createInstallmentPlan = async (req, res) => {
  const { Installment } = require('../models');
  const invoice = await Invoice.findOne({ where: { id: req.params.invoiceId, user_id: req.userId } });
  if (!invoice) throw new AppError('Invoice not found', 404);

  const { installments } = req.body; // Array of { percentage, amount, due_date }

  // Clear existing installments
  await Installment.destroy({ where: { invoice_id: invoice.id } });

  const created = await Installment.bulkCreate(
    installments.map((inst, idx) => ({
      invoice_id: invoice.id,
      installment_number: idx + 1,
      type: inst.percentage ? 'percentage' : 'fixed',
      percentage: inst.percentage || null,
      amount: inst.percentage ? (parseFloat(invoice.total) * inst.percentage) / 100 : inst.amount,
      due_date: inst.due_date,
      status: 'pending',
    }))
  );

  await invoice.update({ installments_enabled: true });
  res.json({ success: true, message: 'Installment plan created', data: created });
};
