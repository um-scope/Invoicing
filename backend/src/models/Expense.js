const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Expense = sequelize.define('Expense', {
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
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
  },
  currency: {
    type: DataTypes.STRING(10),
    defaultValue: 'NGN',
  },
  category: {
    type: DataTypes.ENUM(
      'rent', 'salaries', 'utilities', 'equipment', 'marketing',
      'travel', 'meals', 'software', 'supplies', 'taxes',
      'insurance', 'maintenance', 'professional_fees', 'other'
    ),
    defaultValue: 'other',
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  receipt_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  expense_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  vendor: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  is_billable: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  client_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'clients', key: 'id' },
  },
  tax_deductible: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'expenses',
  indexes: [
    { fields: ['user_id'] },
    { fields: ['expense_date'] },
    { fields: ['category'] },
  ],
});

module.exports = Expense;
