const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Installment = sequelize.define('Installment', {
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
  installment_number: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM('percentage', 'fixed'),
    defaultValue: 'fixed',
  },
  percentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
  },
  amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
  },
  due_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'paid', 'overdue'),
    defaultValue: 'pending',
  },
  paid_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  payment_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'payments', key: 'id' },
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'installments',
  indexes: [{ fields: ['invoice_id'] }],
});

module.exports = Installment;
