const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Subscription = sequelize.define('Subscription', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  plan: {
    type: DataTypes.ENUM('free', 'pro', 'business'),
    defaultValue: 'free',
  },
  status: {
    type: DataTypes.ENUM('active', 'cancelled', 'expired', 'past_due', 'trialing'),
    defaultValue: 'active',
  },
  billing_cycle: {
    type: DataTypes.ENUM('monthly', 'yearly'),
    defaultValue: 'monthly',
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  currency: {
    type: DataTypes.STRING(10),
    defaultValue: 'NGN',
  },
  paystack_subscription_code: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  paystack_customer_code: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  paystack_plan_code: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  starts_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  ends_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  trial_ends_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  cancelled_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  invoice_limit: {
    type: DataTypes.INTEGER,
    defaultValue: 5, // free plan default
  },
  features: {
    type: DataTypes.JSON,
    defaultValue: {
      payment_links: false,
      installments: false,
      late_fees: false,
      whatsapp_reminders: false,
      recurring_invoices: false,
      expense_tracking: false,
      team_accounts: false,
      advanced_reports: false,
    },
  },
}, {
  tableName: 'subscriptions',
  indexes: [
    { fields: ['user_id'] },
    { fields: ['status'] },
    { fields: ['ends_at'] },
  ],
});

module.exports = Subscription;
