const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Payment = sequelize.define('Payment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  invoice_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'invoices', key: 'id' },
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
  amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
  },
  currency: {
    type: DataTypes.STRING(10),
    defaultValue: 'NGN',
  },
  provider: {
    type: DataTypes.ENUM('paystack', 'flutterwave', 'bank_transfer', 'cash', 'other'),
    allowNull: false,
  },
  provider_reference: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  provider_transaction_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('pending', 'success', 'failed', 'reversed'),
    defaultValue: 'pending',
  },
  payment_type: {
    type: DataTypes.ENUM('full', 'partial', 'installment'),
    defaultValue: 'full',
  },
  payment_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  receipt_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  proof_of_payment: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  webhook_data: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  is_manual: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  approved_by: {
    type: DataTypes.UUID,
    allowNull: true,
  },
}, {
  tableName: 'payments',
  indexes: [
    { fields: ['invoice_id'] },
    { fields: ['user_id'] },
    { fields: ['provider_reference'] },
    { fields: ['status'] },
  ],
});

module.exports = Payment;
