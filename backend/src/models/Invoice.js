const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const Invoice = sequelize.define('Invoice', {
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
  client_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'clients', key: 'id' },
  },
  invoice_number: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
  },
  public_token: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    defaultValue: () => uuidv4(),
  },
  status: {
    type: DataTypes.ENUM('draft', 'sent', 'viewed', 'partially_paid', 'paid', 'overdue', 'cancelled'),
    defaultValue: 'draft',
  },
  issue_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  due_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  subtotal: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  discount_type: {
    type: DataTypes.ENUM('percentage', 'fixed'),
    allowNull: true,
  },
  discount_value: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  discount_amount: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  vat_rate: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0,
  },
  vat_amount: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  total: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  amount_paid: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  balance_due: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  currency: {
    type: DataTypes.STRING(10),
    defaultValue: 'NGN',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  terms: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  payment_link: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  payment_reference: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  payment_provider: {
    type: DataTypes.ENUM('paystack', 'flutterwave', 'bank_transfer', 'cash', null),
    allowNull: true,
  },
  is_recurring: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  recurring_frequency: {
    type: DataTypes.ENUM('weekly', 'monthly', 'quarterly', 'yearly', null),
    allowNull: true,
  },
  recurring_end_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  parent_invoice_id: {
    type: DataTypes.UUID,
    allowNull: true, // for recurring child invoices
  },
  late_fee_applied: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  late_fee_amount: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  viewed_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  sent_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  paid_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  installments_enabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  proof_of_payment: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  bank_reconciled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'invoices',
  indexes: [
    { fields: ['user_id'] },
    { fields: ['client_id'] },
    { fields: ['invoice_number'] },
    { fields: ['status'] },
    { fields: ['public_token'] },
    { fields: ['due_date'] },
  ],
});

module.exports = Invoice;
