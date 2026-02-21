const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BusinessProfile = sequelize.define('BusinessProfile', {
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
  business_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  business_type: {
    type: DataTypes.ENUM('freelancer', 'agency', 'sme', 'vendor', 'consultant', 'other'),
    defaultValue: 'freelancer',
  },
  logo: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  website: {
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
    defaultValue: 'Lagos',
  },
  country: {
    type: DataTypes.STRING(100),
    defaultValue: 'Nigeria',
  },
  vat_enabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  vat_number: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  vat_rate: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 7.50, // Nigeria VAT
  },
  currency: {
    type: DataTypes.STRING(10),
    defaultValue: 'NGN',
  },
  invoice_prefix: {
    type: DataTypes.STRING(20),
    defaultValue: 'INV',
  },
  invoice_counter: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
  },
  invoice_due_days: {
    type: DataTypes.INTEGER,
    defaultValue: 14,
  },
  bank_name: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  bank_account_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  bank_account_number: {
    type: DataTypes.STRING(30),
    allowNull: true,
  },
  bank_sort_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  invoice_terms: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: 'Payment is due within 14 days. Late payments may attract additional charges.',
  },
  invoice_footer: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: 'Thank you for your business!',
  },
  primary_color: {
    type: DataTypes.STRING(10),
    defaultValue: '#1a56db',
  },
  secondary_color: {
    type: DataTypes.STRING(10),
    defaultValue: '#6b7280',
  },
}, {
  tableName: 'business_profiles',
  indexes: [{ fields: ['user_id'], unique: true }],
});

module.exports = BusinessProfile;
