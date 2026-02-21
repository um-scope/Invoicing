const { Subscription, User } = require('../models');
const paymentService = require('../services/paymentService');
const { AppError } = require('../middleware/errorHandler');

const PLAN_CONFIG = {
  free: {
    invoice_limit: 5,
    features: {
      payment_links: false, installments: false, late_fees: false,
      whatsapp_reminders: false, recurring_invoices: false, expense_tracking: false,
      team_accounts: false, advanced_reports: false,
    },
  },
  pro: {
    invoice_limit: null, // unlimited
    monthly_price: 5000,
    yearly_price: 50000,
    features: {
      payment_links: true, installments: true, late_fees: true,
      whatsapp_reminders: true, recurring_invoices: true, expense_tracking: true,
      team_accounts: false, advanced_reports: false,
    },
  },
  business: {
    invoice_limit: null,
    monthly_price: 15000,
    yearly_price: 150000,
    features: {
      payment_links: true, installments: true, late_fees: true,
      whatsapp_reminders: true, recurring_invoices: true, expense_tracking: true,
      team_accounts: true, advanced_reports: true,
    },
  },
};

exports.getPlans = async (req, res) => {
  res.json({
    success: true,
    data: {
      plans: [
        {
          id: 'free',
          name: 'Free',
          description: 'Perfect for getting started',
          price: { monthly: 0, yearly: 0 },
          invoice_limit: 5,
          features: ['5 invoices/month', 'Basic invoice creation', 'Email reminders', 'PDF download'],
        },
        {
          id: 'pro',
          name: 'Pro',
          description: 'For freelancers and growing businesses',
          price: { monthly: 5000, yearly: 50000 },
          invoice_limit: 'Unlimited',
          popular: true,
          features: [
            'Unlimited invoices', 'Paystack & Flutterwave payments', 'Installment plans',
            'Late fee automation', 'WhatsApp & SMS reminders', 'Recurring invoices',
            'Expense tracking', 'Profit reports',
          ],
        },
        {
          id: 'business',
          name: 'Business',
          description: 'For agencies and teams',
          price: { monthly: 15000, yearly: 150000 },
          invoice_limit: 'Unlimited',
          features: [
            'Everything in Pro', 'Team accounts (up to 10)', 'Role-based permissions',
            'Advanced analytics', 'Priority support', 'Custom branding',
          ],
        },
      ],
    },
  });
};

exports.getCurrent = async (req, res) => {
  let subscription = await Subscription.findOne({ where: { user_id: req.userId } });
  if (!subscription) {
    subscription = await Subscription.create({
      user_id: req.userId,
      plan: 'free',
      status: 'active',
      ...PLAN_CONFIG.free,
      starts_at: new Date(),
    });
  }
  res.json({ success: true, data: subscription });
};

exports.initializeUpgrade = async (req, res) => {
  const { plan, billing_cycle = 'monthly' } = req.body;

  if (!['pro', 'business'].includes(plan)) {
    throw new AppError('Invalid plan', 400);
  }

  const planConfig = PLAN_CONFIG[plan];
  const amount = billing_cycle === 'yearly' ? planConfig.yearly_price : planConfig.monthly_price;
  const reference = paymentService.generateReference('SUB');

  const result = await paymentService.paystackInitialize({
    email: req.user.email,
    amount,
    reference,
    callbackUrl: `${process.env.FRONTEND_URL}/subscription/callback?ref=${reference}&plan=${plan}&cycle=${billing_cycle}`,
    metadata: {
      plan,
      billing_cycle,
      user_id: req.userId,
      type: 'subscription_upgrade',
    },
  });

  if (!result?.success) throw new AppError(result?.error || 'Failed to initialize payment', 400);

  res.json({
    success: true,
    data: {
      payment_link: result.data.authorization_url,
      reference,
      amount,
      plan,
      billing_cycle,
    },
  });
};

exports.handleUpgradeCallback = async (req, res) => {
  const { reference, plan, cycle } = req.query;
  if (!reference) throw new AppError('Reference required', 400);

  const verifyResult = await paymentService.paystackVerify(reference);
  if (!verifyResult?.success || verifyResult.data.status !== 'success') {
    throw new AppError('Payment verification failed', 400);
  }

  const planConfig = PLAN_CONFIG[plan];
  const now = new Date();
  const endsAt = new Date(now);
  endsAt.setMonth(endsAt.getMonth() + (cycle === 'yearly' ? 12 : 1));

  let subscription = await Subscription.findOne({ where: { user_id: req.userId } });
  await subscription.update({
    plan,
    status: 'active',
    billing_cycle: cycle,
    amount: cycle === 'yearly' ? planConfig.yearly_price : planConfig.monthly_price,
    invoice_limit: null,
    features: planConfig.features,
    starts_at: now,
    ends_at: endsAt,
    paystack_customer_code: verifyResult.data.customer?.customer_code,
  });

  res.json({ success: true, message: `Upgraded to ${plan} plan successfully`, data: subscription });
};

exports.cancel = async (req, res) => {
  const subscription = await Subscription.findOne({ where: { user_id: req.userId } });
  if (!subscription || subscription.plan === 'free') {
    throw new AppError('No active paid subscription', 400);
  }

  if (subscription.paystack_subscription_code) {
    await paymentService.paystackCancelSubscription(subscription.paystack_subscription_code);
  }

  await subscription.update({ status: 'cancelled', cancelled_at: new Date() });
  res.json({ success: true, message: 'Subscription cancelled. Access continues until period ends.' });
};
