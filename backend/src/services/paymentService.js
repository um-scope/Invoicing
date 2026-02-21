const axios = require('axios');
const crypto = require('crypto');
const logger = require('../utils/logger');

class PaymentService {
  // ─── PAYSTACK ──────────────────────────────────────────────────────
  async paystackInitialize({ email, amount, reference, callbackUrl, metadata = {} }) {
    try {
      const response = await axios.post(
        `${process.env.PAYSTACK_BASE_URL}/transaction/initialize`,
        {
          email,
          amount: Math.round(amount * 100), // Paystack uses kobo
          reference,
          callback_url: callbackUrl,
          metadata: { ...metadata, custom_fields: [] },
          channels: ['card', 'bank', 'bank_transfer', 'mobile_money', 'ussd'],
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return { success: true, data: response.data.data };
    } catch (error) {
      logger.error('Paystack initialize error:', error.response?.data || error.message);
      return { success: false, error: error.response?.data?.message || error.message };
    }
  }

  async paystackVerify(reference) {
    try {
      const response = await axios.get(
        `${process.env.PAYSTACK_BASE_URL}/transaction/verify/${reference}`,
        { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
      );
      return { success: true, data: response.data.data };
    } catch (error) {
      logger.error('Paystack verify error:', error.response?.data || error.message);
      return { success: false, error: error.response?.data?.message || error.message };
    }
  }

  verifyPaystackWebhook(body, signature) {
    const hash = crypto
      .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
      .update(JSON.stringify(body))
      .digest('hex');
    return hash === signature;
  }

  async paystackCreateSubscription({ email, planCode, startDate }) {
    try {
      const response = await axios.post(
        `${process.env.PAYSTACK_BASE_URL}/subscription`,
        { customer: email, plan: planCode, start_date: startDate },
        { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
      );
      return { success: true, data: response.data.data };
    } catch (error) {
      logger.error('Paystack subscription error:', error.response?.data || error.message);
      return { success: false, error: error.response?.data?.message || error.message };
    }
  }

  async paystackCancelSubscription(subscriptionCode, token) {
    try {
      const response = await axios.post(
        `${process.env.PAYSTACK_BASE_URL}/subscription/disable`,
        { code: subscriptionCode, token },
        { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
      );
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || error.message };
    }
  }

  // ─── FLUTTERWAVE ──────────────────────────────────────────────────
  async flutterwaveInitialize({ email, amount, reference, redirectUrl, customer, metadata = {} }) {
    try {
      const response = await axios.post(
        `${process.env.FLUTTERWAVE_BASE_URL}/payments`,
        {
          tx_ref: reference,
          amount,
          currency: 'NGN',
          redirect_url: redirectUrl,
          customer: { email, name: customer?.name || '', phone_number: customer?.phone || '' },
          customizations: { title: 'SmartInvoice Payment', logo: '' },
          meta: metadata,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return { success: true, data: response.data.data };
    } catch (error) {
      logger.error('Flutterwave initialize error:', error.response?.data || error.message);
      return { success: false, error: error.response?.data?.message || error.message };
    }
  }

  async flutterwaveVerify(transactionId) {
    try {
      const response = await axios.get(
        `${process.env.FLUTTERWAVE_BASE_URL}/transactions/${transactionId}/verify`,
        { headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}` } }
      );
      return { success: true, data: response.data.data };
    } catch (error) {
      logger.error('Flutterwave verify error:', error.response?.data || error.message);
      return { success: false, error: error.response?.data?.message || error.message };
    }
  }

  verifyFlutterwaveWebhook(body, signature) {
    const hash = crypto
      .createHmac('sha256', process.env.FLUTTERWAVE_WEBHOOK_SECRET)
      .update(JSON.stringify(body))
      .digest('hex');
    return hash === signature;
  }

  generateReference(prefix = 'SI') {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }
}

module.exports = new PaymentService();
