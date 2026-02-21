const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ReminderLog = sequelize.define('ReminderLog', {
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
  channel: {
    type: DataTypes.ENUM('email', 'whatsapp', 'sms', 'push'),
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM('before_due', 'on_due', 'after_due', 'weekly_followup', 'late_fee', 'payment_received'),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'sent', 'delivered', 'failed'),
    defaultValue: 'pending',
  },
  recipient: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  subject: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  sent_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  error_message: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'reminder_logs',
  indexes: [
    { fields: ['invoice_id'] },
    { fields: ['user_id'] },
    { fields: ['sent_at'] },
  ],
});

module.exports = ReminderLog;
