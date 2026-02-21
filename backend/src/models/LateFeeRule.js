const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const LateFeeRule = sequelize.define('LateFeeRule', {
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
    type: DataTypes.STRING(100),
    allowNull: false,
    defaultValue: 'Default Late Fee',
  },
  fee_type: {
    type: DataTypes.ENUM('percentage', 'fixed'),
    defaultValue: 'percentage',
  },
  fee_value: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 1.5,
  },
  grace_period_days: {
    type: DataTypes.INTEGER,
    defaultValue: 3,
    comment: 'Days after due date before applying late fee',
  },
  apply_once: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'If false, applies repeatedly at specified frequency',
  },
  apply_frequency_days: {
    type: DataTypes.INTEGER,
    defaultValue: 30,
    comment: 'Days between repeated late fee applications',
  },
  max_fee: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: true,
    comment: 'Maximum total late fee cap',
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'late_fee_rules',
  indexes: [{ fields: ['user_id'] }],
});

module.exports = LateFeeRule;
