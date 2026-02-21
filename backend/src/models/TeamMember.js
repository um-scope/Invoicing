const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const TeamMember = sequelize.define('TeamMember', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  owner_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
    comment: 'The business owner',
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
    comment: 'The team member user account (null if not registered yet)',
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('owner', 'accountant', 'staff', 'viewer'),
    defaultValue: 'staff',
  },
  permissions: {
    type: DataTypes.JSON,
    defaultValue: {
      invoices: { view: true, create: false, edit: false, delete: false },
      clients: { view: true, create: false, edit: false, delete: false },
      payments: { view: true, create: false, edit: false },
      expenses: { view: true, create: false, edit: false, delete: false },
      reports: { view: false },
      settings: { view: false, edit: false },
    },
  },
  status: {
    type: DataTypes.ENUM('pending', 'active', 'inactive'),
    defaultValue: 'pending',
  },
  invite_token: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  invite_expires_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  joined_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'team_members',
  indexes: [
    { fields: ['owner_id'] },
    { fields: ['user_id'] },
    { fields: ['email'] },
  ],
});

module.exports = TeamMember;
