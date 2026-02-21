const { LateFeeRule, Invoice, Client, BusinessProfile, ReminderLog, Notification } = require('../models');
const emailService = require('../services/emailService');
const notificationService = require('../services/notificationService');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

// ─── Late Fee Rules ──────────────────────────────────────────────────
exports.getLateFeeRules = async (req, res) => {
  const rules = await LateFeeRule.findAll({ where: { user_id: req.userId } });
  res.json({ success: true, data: rules });
};

exports.createLateFeeRule = async (req, res) => {
  const { name, fee_type, fee_value, grace_period_days, apply_once, apply_frequency_days, max_fee } = req.body;
  const rule = await LateFeeRule.create({
    user_id: req.userId, name, fee_type, fee_value, grace_period_days, apply_once, apply_frequency_days, max_fee,
  });
  res.status(201).json({ success: true, data: rule });
};

exports.updateLateFeeRule = async (req, res) => {
  const rule = await LateFeeRule.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!rule) throw new AppError('Rule not found', 404);
  await rule.update(req.body);
  res.json({ success: true, data: rule });
};

exports.deleteLateFeeRule = async (req, res) => {
  const rule = await LateFeeRule.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!rule) throw new AppError('Rule not found', 404);
  await rule.destroy();
  res.json({ success: true, message: 'Late fee rule deleted' });
};

// ─── Apply Late Fee Manually ─────────────────────────────────────────
exports.applyLateFee = async (req, res) => {
  const invoice = await Invoice.findOne({
    where: { id: req.params.invoiceId, user_id: req.userId },
    include: [{ model: Client, as: 'client' }],
  });
  if (!invoice) throw new AppError('Invoice not found', 404);

  const { rule_id } = req.body;
  const rule = await LateFeeRule.findOne({ where: { id: rule_id, user_id: req.userId } });
  if (!rule) throw new AppError('Late fee rule not found', 404);

  const lateFeeAmount = rule.fee_type === 'percentage'
    ? (parseFloat(invoice.total) * rule.fee_value) / 100
    : rule.fee_value;

  const capped = rule.max_fee ? Math.min(lateFeeAmount, rule.max_fee) : lateFeeAmount;

  const newTotal = parseFloat(invoice.total) + capped;
  const newBalance = parseFloat(invoice.balance_due) + capped;

  await invoice.update({
    late_fee_applied: true,
    late_fee_amount: parseFloat(invoice.late_fee_amount || 0) + capped,
    total: newTotal,
    balance_due: newBalance,
  });

  // Notify client
  const business = await BusinessProfile.findOne({ where: { user_id: req.userId } });
  if (invoice.client?.email) {
    await emailService.sendLateFeeNotification({
      to: invoice.client.email,
      clientName: invoice.client.name,
      invoice: await Invoice.findByPk(invoice.id),
      lateFeeAmount: capped,
      businessName: business?.business_name,
    });
  }

  await Notification.create({
    user_id: req.userId,
    type: 'late_fee_applied',
    title: 'Late Fee Applied',
    message: `Late fee of ₦${capped.toLocaleString()} applied to Invoice #${invoice.invoice_number}`,
    data: { invoice_id: invoice.id, fee_amount: capped },
  });

  res.json({ success: true, message: `Late fee of ₦${capped.toLocaleString()} applied`, data: invoice });
};

// ─── Reminder Logs ───────────────────────────────────────────────────
exports.getReminderLogs = async (req, res) => {
  const { invoice_id, limit = 20, page = 1 } = req.query;
  const where = { user_id: req.userId };
  if (invoice_id) where.invoice_id = invoice_id;

  const { count, rows } = await ReminderLog.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: (parseInt(page) - 1) * parseInt(limit),
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, data: rows, meta: { total: count, page: parseInt(page), limit: parseInt(limit) } });
};

exports.sendManualReminder = async (req, res) => {
  const { channels = ['email'] } = req.body;

  const invoice = await Invoice.findOne({
    where: { id: req.params.invoiceId, user_id: req.userId },
    include: [{ model: Client, as: 'client' }],
  });
  if (!invoice) throw new AppError('Invoice not found', 404);
  if (invoice.status === 'paid') throw new AppError('Invoice is already paid', 400);

  const business = await BusinessProfile.findOne({ where: { user_id: req.userId } });
  const user = req.user;

  const results = await notificationService.sendInvoiceReminder({
    invoice,
    client: invoice.client,
    user,
    business,
    type: 'after_due',
    channels,
  });

  // Log reminders
  for (const result of results) {
    await ReminderLog.create({
      invoice_id: invoice.id,
      user_id: req.userId,
      client_id: invoice.client_id,
      channel: result.channel,
      type: 'after_due',
      status: result.success ? 'sent' : 'failed',
      recipient: result.channel === 'email' ? invoice.client?.email : invoice.client?.phone,
      sent_at: result.success ? new Date() : null,
      error_message: result.error || null,
    });
  }

  res.json({ success: true, message: 'Reminder sent', data: results });
};

// ─── Notifications ────────────────────────────────────────────────────
exports.getNotifications = async (req, res) => {
  const { page = 1, limit = 20, unread_only } = req.query;
  const where = { user_id: req.userId };
  if (unread_only === 'true') where.is_read = false;

  const { count, rows } = await Notification.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset: (parseInt(page) - 1) * parseInt(limit),
    order: [['created_at', 'DESC']],
  });

  const unreadCount = await Notification.count({ where: { user_id: req.userId, is_read: false } });

  res.json({ success: true, data: rows, unread_count: unreadCount, meta: { total: count } });
};

exports.markNotificationRead = async (req, res) => {
  if (req.params.id === 'all') {
    await Notification.update({ is_read: true, read_at: new Date() }, { where: { user_id: req.userId } });
    return res.json({ success: true, message: 'All notifications marked as read' });
  }

  await Notification.update(
    { is_read: true, read_at: new Date() },
    { where: { id: req.params.id, user_id: req.userId } }
  );
  res.json({ success: true, message: 'Notification marked as read' });
};
