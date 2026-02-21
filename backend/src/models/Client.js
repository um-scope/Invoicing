const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Client = sequelize.define('Client', {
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
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: { notEmpty: true, len: [2, 255] },
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: { isEmail: true },
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  company: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  city: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  state: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  country: {
    type: DataTypes.STRING(100),
    defaultValue: 'Nigeria',
  },
  tax_id: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  payment_behavior: {
    type: DataTypes.ENUM('on_time', 'sometimes_late', 'usually_late', 'new'),
    defaultValue: 'new',
  },
  total_invoiced: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  total_paid: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  outstanding_balance: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'clients',
  indexes: [
    { fields: ['user_id'] },
    { fields: ['email'] },
  ],
});

module.exports = Client;
