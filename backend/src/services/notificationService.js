const axios = require('axios');
const logger = require('../utils/logger');
const emailService = require('./emailService');

class NotificationService {
  // ─── WhatsApp Cloud API ────────────────────────────────────────────
  async sendWhatsApp(to, message) {
    try {
      if (!process.env.WHATSAPP_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID) {
        logger.warn('WhatsApp not configured');
        return { success: false, error: 'WhatsApp not configured' };
      }

      const phone = to.replace(/[^0-9]/g, '');
      const formattedPhone = phone.startsWith('0') ? `234${phone.slice(1)}` : phone;

      const response = await axios.post(
        `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'text',
          text: { preview_url: true, body: message },
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );
      logger.info(`WhatsApp sent to ${formattedPhone}`);
      return { success: true, data: response.data };
    } catch (error) {
      logger.error('WhatsApp error:', error.response?.data || error.message);
      return { success: false, error: error.response?.data?.error?.message || error.message };
    }
  }

  // ─── SMS via Africa's Talking ──────────────────────────────────────
  async sendSMS(to, message) {
    try {
      if (!process.env.AT_API_KEY) {
        logger.warn('SMS (Africa\'s Talking) not configured');
        return { success: false, error: 'SMS not configured' };
      }

      const response = await axios.post(
        'https://api.africastalking.com/version1/messaging',
        new URLSearchParams({
          username: process.env.AT_USERNAME || 'sandbox',
          to: to.startsWith('+') ? to : `+234${to.replace(/^0/, '')}`,
          message,
          from: 'SmartInvc',
        }),
        {
          headers: {
            apiKey: process.env.AT_API_KEY,
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
          },
        }
      );
      logger.info(`SMS sent to ${to}`);
      return { success: true, data: response.data };
    } catch (error) {
      logger.error('SMS error:', error.response?.data || error.message);
      return { success: false, error: error.message };
    }
  }

  // ─── Multi-channel reminder sender ────────────────────────────────
  async sendInvoiceReminder({ invoice, client, user, business, type, channels }) {
    const results = [];

    const paymentUrl = `${process.env.FRONTEND_URL}/invoice/${invoice.public_token}`;
    const typeLabel = {
      before_due: '24-hour reminder',
      on_due: 'due today reminder',
      after_due: 'overdue notice (3 days)',
      weekly_followup: 'weekly follow-up',
    }[type] || 'payment reminder';

    const amount = parseFloat(invoice.balance_due).toLocaleString('en-NG', { minimumFractionDigits: 2 });

    for (const channel of channels) {
      let result;

      if (channel === 'email' && client.email) {
        result = await emailService.sendPaymentReminder({
          to: client.email,
          clientName: client.name,
          invoice,
          businessName: business?.business_name || user.email,
          type,
        });
        results.push({ channel: 'email', ...result });

      } else if (channel === 'whatsapp' && client.phone) {
        const msg = this.buildWhatsAppMessage({ clientName: client.name, invoice, amount, paymentUrl, business, type });
        result = await this.sendWhatsApp(client.phone, msg);
        results.push({ channel: 'whatsapp', ...result });

      } else if (channel === 'sms' && client.phone) {
        const msg = `SmartInvoice: Hi ${client.name}, Invoice #${invoice.invoice_number} for ₦${amount} is outstanding. Pay now: ${paymentUrl}`;
        result = await this.sendSMS(client.phone, msg);
        results.push({ channel: 'sms', ...result });
      }
    }

    return results;
  }

  buildWhatsAppMessage({ clientName, invoice, amount, paymentUrl, business, type }) {
    const greetings = {
      before_due: `📩 *Payment Reminder*\n\nHi ${clientName},\n\nThis is a friendly reminder that your invoice is due in *24 hours*.\n\n`,
      on_due: `⏰ *Payment Due Today*\n\nHi ${clientName},\n\nYour invoice is due *today*.\n\n`,
      after_due: `🔴 *Overdue Invoice*\n\nHi ${clientName},\n\nYour invoice is *overdue*. Please arrange payment immediately.\n\n`,
      weekly_followup: `🔔 *Follow-up: Outstanding Invoice*\n\nHi ${clientName},\n\nWe're following up on your outstanding invoice.\n\n`,
    };

    return `${greetings[type] || greetings.after_due}*Invoice:* #${invoice.invoice_number}\n*Amount Due:* ₦${amount}\n*Due Date:* ${invoice.due_date}\n*From:* ${business?.business_name || 'SmartInvoice'}\n\n💳 *Pay Now:* ${paymentUrl}\n\nThank you! 🙏`;
  }
}

module.exports = new NotificationService();
