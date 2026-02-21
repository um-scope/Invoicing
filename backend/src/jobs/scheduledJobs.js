const cron = require('node-cron');
const { Op } = require('sequelize');
const { Invoice, Client, User, BusinessProfile, LateFeeRule, ReminderLog, Notification, InvoiceItem, Subscription } = require('../models');
const emailService = require('../services/emailService');
const notificationService = require('../services/notificationService');
const logger = require('../utils/logger');

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// ─── Update overdue invoice statuses ────────────────────────────────
const updateOverdueInvoices = async () => {
  const now = new Date();
  const updated = await Invoice.update(
    { status: 'overdue' },
    {
      where: {
        status: { [Op.in]: ['sent', 'viewed', 'partially_paid'] },
        due_date: { [Op.lt]: now },
      },
    }
  );
  if (updated[0] > 0) logger.info(`Marked ${updated[0]} invoices as overdue`);
};

// ─── Send automated reminders ────────────────────────────────────────
const sendAutomatedReminders = async () => {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const threeDaysAgo = new Date(now);
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  try {
    // 24-hour before due reminders
    const beforeDueInvoices = await Invoice.findAll({
      where: {
        status: { [Op.in]: ['sent', 'viewed', 'partially_paid'] },
        due_date: {
          [Op.between]: [
            now.toISOString().split('T')[0],
            tomorrow.toISOString().split('T')[0],
          ],
        },
      },
      include: [
        { model: Client, as: 'client' },
        { model: User, as: 'user', include: [{ association: 'businessProfile' }, { association: 'subscription' }] },
      ],
    });

    for (const invoice of beforeDueInvoices) {
      // Check if reminder already sent today
      const alreadySent = await ReminderLog.findOne({
        where: {
          invoice_id: invoice.id,
          type: 'before_due',
          created_at: { [Op.gte]: new Date(now.setHours(0, 0, 0, 0)) },
        },
      });
      if (alreadySent) continue;

      await sendInvoiceReminders(invoice, 'before_due');
    }

    // On due date reminders
    const dueTodayInvoices = await Invoice.findAll({
      where: {
        status: { [Op.in]: ['sent', 'viewed', 'partially_paid'] },
        due_date: now.toISOString().split('T')[0],
      },
      include: [
        { model: Client, as: 'client' },
        { model: User, as: 'user', include: [{ association: 'businessProfile' }, { association: 'subscription' }] },
      ],
    });

    for (const invoice of dueTodayInvoices) {
      const alreadySent = await ReminderLog.findOne({
        where: {
          invoice_id: invoice.id,
          type: 'on_due',
          created_at: { [Op.gte]: new Date(now.setHours(0, 0, 0, 0)) },
        },
      });
      if (alreadySent) continue;
      await sendInvoiceReminders(invoice, 'on_due');
    }

    // 3 days overdue
    const overdueInvoices = await Invoice.findAll({
      where: {
        status: 'overdue',
        due_date: threeDaysAgo.toISOString().split('T')[0],
      },
      include: [
        { model: Client, as: 'client' },
        { model: User, as: 'user', include: [{ association: 'businessProfile' }, { association: 'subscription' }] },
      ],
    });

    for (const invoice of overdueInvoices) {
      await sendInvoiceReminders(invoice, 'after_due');
    }

    logger.info('Automated reminders processed successfully');
  } catch (error) {
    logger.error('Error in sendAutomatedReminders:', error);
  }
};

const sendInvoiceReminders = async (invoice, type) => {
  const user = invoice.user;
  const sub = user?.subscription;
  const business = user?.businessProfile;

  const channels = ['email'];
  if (sub?.features?.whatsapp_reminders && invoice.client?.phone) channels.push('whatsapp');

  const results = await notificationService.sendInvoiceReminder({
    invoice,
    client: invoice.client,
    user,
    business,
    type,
    channels,
  });

  for (const result of results) {
    await ReminderLog.create({
      invoice_id: invoice.id,
      user_id: invoice.user_id,
      client_id: invoice.client_id,
      channel: result.channel,
      type,
      status: result.success ? 'sent' : 'failed',
      recipient: result.channel === 'email' ? invoice.client?.email : invoice.client?.phone,
      sent_at: result.success ? new Date() : null,
      error_message: result.error || null,
    });
  }
};

// ─── Auto apply late fees ─────────────────────────────────────────────
const applyLateFees = async () => {
  const now = new Date();

  const overdueInvoices = await Invoice.findAll({
    where: {
      status: 'overdue',
      late_fee_applied: false,
    },
    include: [
      { model: Client, as: 'client' },
      { model: User, as: 'user' },
    ],
  });

  for (const invoice of overdueInvoices) {
    try {
      const rule = await LateFeeRule.findOne({
        where: { user_id: invoice.user_id, is_active: true },
      });
      if (!rule) continue;

      const daysOverdue = Math.floor((now - new Date(invoice.due_date)) / (1000 * 60 * 60 * 24));
      if (daysOverdue < rule.grace_period_days) continue;

      const lateFeeAmount = rule.fee_type === 'percentage'
        ? (parseFloat(invoice.total) * rule.fee_value) / 100
        : rule.fee_value;

      const capped = rule.max_fee ? Math.min(lateFeeAmount, parseFloat(rule.max_fee)) : lateFeeAmount;

      await invoice.update({
        late_fee_applied: true,
        late_fee_amount: parseFloat(invoice.late_fee_amount || 0) + capped,
        total: parseFloat(invoice.total) + capped,
        balance_due: parseFloat(invoice.balance_due) + capped,
      });

      // Notify client
      const business = await BusinessProfile.findOne({ where: { user_id: invoice.user_id } });
      if (invoice.client?.email) {
        await emailService.sendLateFeeNotification({
          to: invoice.client.email,
          clientName: invoice.client.name,
          invoice,
          lateFeeAmount: capped,
          businessName: business?.business_name,
        });
      }

      // Notify owner
      await Notification.create({
        user_id: invoice.user_id,
        type: 'late_fee_applied',
        title: 'Late Fee Auto-Applied',
        message: `Late fee of ₦${capped.toLocaleString()} applied to Invoice #${invoice.invoice_number}`,
        data: { invoice_id: invoice.id, fee_amount: capped },
      });

      logger.info(`Late fee applied to invoice ${invoice.invoice_number}: ₦${capped}`);
    } catch (error) {
      logger.error(`Error applying late fee to invoice ${invoice.id}:`, error);
    }
  }
};

// ─── Generate recurring invoices ──────────────────────────────────────
const generateRecurringInvoices = async () => {
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  const recurringInvoices = await Invoice.findAll({
    where: {
      is_recurring: true,
      status: { [Op.in]: ['paid', 'sent', 'viewed'] },
      [Op.or]: [
        { recurring_end_date: null },
        { recurring_end_date: { [Op.gte]: today } },
      ],
    },
    include: [
      { model: InvoiceItem, as: 'items' },
      { model: Client, as: 'client' },
      { model: User, as: 'user', include: [{ association: 'businessProfile' }] },
    ],
  });

  for (const invoice of recurringInvoices) {
    try {
      const nextDueDate = calculateNextDate(invoice.due_date, invoice.recurring_frequency);
      if (!nextDueDate) continue;

      const nextDateStr = nextDueDate.toISOString().split('T')[0];
      if (nextDateStr !== todayStr) continue;

      // Check if already generated for this period
      const existing = await Invoice.findOne({
        where: {
          parent_invoice_id: invoice.id,
          due_date: nextDueDate,
        },
      });
      if (existing) continue;

      const { InvoiceItem: InvItem } = require('../models');
      const business = invoice.user?.businessProfile;

      // Generate new invoice number
      const prefix = business?.invoice_prefix || 'INV';
      const counter = business?.invoice_counter || 1;
      const newNumber = `${prefix}-${new Date().getFullYear()}-${String(counter).padStart(4, '0')}`;
      if (business) await business.increment('invoice_counter');

      const newInvoice = await Invoice.create({
        user_id: invoice.user_id,
        client_id: invoice.client_id,
        invoice_number: newNumber,
        issue_date: today,
        due_date: nextDueDate,
        subtotal: invoice.subtotal,
        discount_type: invoice.discount_type,
        discount_value: invoice.discount_value,
        discount_amount: invoice.discount_amount,
        vat_rate: invoice.vat_rate,
        vat_amount: invoice.vat_amount,
        total: invoice.total,
        balance_due: invoice.total,
        currency: invoice.currency,
        notes: invoice.notes,
        terms: invoice.terms,
        parent_invoice_id: invoice.id,
        is_recurring: false,
        status: 'draft',
      });

      await InvItem.bulkCreate(invoice.items.map(item => ({
        invoice_id: newInvoice.id,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        unit: item.unit,
        total: item.total,
        sort_order: item.sort_order,
      })));

      // Auto send
      if (invoice.client?.email) {
        const pdfService = require('../services/pdfService');
        const pdfBuffer = await pdfService.generateInvoicePDF(newInvoice, invoice.items, invoice.client, business);
        await emailService.sendInvoice({
          to: invoice.client.email,
          clientName: invoice.client.name,
          invoice: newInvoice,
          businessProfile: business,
          pdfBuffer,
        });
        await newInvoice.update({ status: 'sent', sent_at: new Date() });
      }

      await Notification.create({
        user_id: invoice.user_id,
        type: 'recurring_generated',
        title: 'Recurring Invoice Generated',
        message: `Invoice #${newNumber} auto-generated for ${invoice.client?.name}`,
        data: { invoice_id: newInvoice.id },
      });

      logger.info(`Recurring invoice generated: ${newNumber}`);
    } catch (error) {
      logger.error(`Error generating recurring invoice ${invoice.id}:`, error);
    }
  }
};

const calculateNextDate = (lastDate, frequency) => {
  const date = new Date(lastDate);
  switch (frequency) {
    case 'weekly': date.setDate(date.getDate() + 7); break;
    case 'monthly': date.setMonth(date.getMonth() + 1); break;
    case 'quarterly': date.setMonth(date.getMonth() + 3); break;
    case 'yearly': date.setFullYear(date.getFullYear() + 1); break;
    default: return null;
  }
  return date;
};

// ─── Update client payment behavior ──────────────────────────────────
const updateClientPaymentBehavior = async () => {
  const { sequelize: seq } = require('../config/database');
  try {
    // Mark clients with multiple overdue invoices as "usually_late"
    await seq.query(`
      UPDATE clients c
      SET payment_behavior = 'usually_late'
      WHERE c.id IN (
        SELECT client_id FROM invoices
        WHERE status = 'overdue'
        GROUP BY client_id
        HAVING COUNT(*) >= 2
      )
    `);

    await seq.query(`
      UPDATE clients c
      SET payment_behavior = 'sometimes_late'
      WHERE c.id IN (
        SELECT client_id FROM invoices
        WHERE status = 'overdue'
        GROUP BY client_id
        HAVING COUNT(*) = 1
      )
      AND payment_behavior = 'new'
    `);

    logger.info('Client payment behavior updated');
  } catch (error) {
    logger.error('Error updating client payment behavior:', error);
  }
};

// ─── Schedule all jobs ────────────────────────────────────────────────
const initializeJobs = () => {
  // Every 30 minutes: Update overdue statuses
  cron.schedule('*/30 * * * *', updateOverdueInvoices);

  // Every hour: Send reminders
  cron.schedule('0 * * * *', sendAutomatedReminders);

  // Daily at 6 AM: Apply late fees
  cron.schedule('0 6 * * *', applyLateFees);

  // Daily at 7 AM: Generate recurring invoices
  cron.schedule('0 7 * * *', generateRecurringInvoices);

  // Daily at midnight: Update client payment behavior
  cron.schedule('0 0 * * *', updateClientPaymentBehavior);

  logger.info('All scheduled jobs initialized');
};

module.exports = { initializeJobs, updateOverdueInvoices, sendAutomatedReminders, applyLateFees };
