const User = require('./User');
const BusinessProfile = require('./BusinessProfile');
const Client = require('./Client');
const Invoice = require('./Invoice');
const InvoiceItem = require('./InvoiceItem');
const Payment = require('./Payment');
const Installment = require('./Installment');
const LateFeeRule = require('./LateFeeRule');
const Expense = require('./Expense');
const Subscription = require('./Subscription');
const TeamMember = require('./TeamMember');
const ReminderLog = require('./ReminderLog');
const Notification = require('./Notification');

// User associations
User.hasOne(BusinessProfile, { foreignKey: 'user_id', as: 'businessProfile', onDelete: 'CASCADE' });
BusinessProfile.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasOne(Subscription, { foreignKey: 'user_id', as: 'subscription', onDelete: 'CASCADE' });
Subscription.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Client, { foreignKey: 'user_id', as: 'clients', onDelete: 'CASCADE' });
Client.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Invoice, { foreignKey: 'user_id', as: 'invoices', onDelete: 'CASCADE' });
Invoice.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Expense, { foreignKey: 'user_id', as: 'expenses', onDelete: 'CASCADE' });
Expense.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(LateFeeRule, { foreignKey: 'user_id', as: 'lateFeeRules', onDelete: 'CASCADE' });
LateFeeRule.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications', onDelete: 'CASCADE' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Client associations
Client.hasMany(Invoice, { foreignKey: 'client_id', as: 'invoices' });
Invoice.belongsTo(Client, { foreignKey: 'client_id', as: 'client' });

Client.hasMany(Payment, { foreignKey: 'client_id', as: 'payments' });
Payment.belongsTo(Client, { foreignKey: 'client_id', as: 'client' });

// Invoice associations
Invoice.hasMany(InvoiceItem, { foreignKey: 'invoice_id', as: 'items', onDelete: 'CASCADE' });
InvoiceItem.belongsTo(Invoice, { foreignKey: 'invoice_id', as: 'invoice' });

Invoice.hasMany(Payment, { foreignKey: 'invoice_id', as: 'payments' });
Payment.belongsTo(Invoice, { foreignKey: 'invoice_id', as: 'invoice' });

Invoice.hasMany(Installment, { foreignKey: 'invoice_id', as: 'installments', onDelete: 'CASCADE' });
Installment.belongsTo(Invoice, { foreignKey: 'invoice_id', as: 'invoice' });

Invoice.hasMany(ReminderLog, { foreignKey: 'invoice_id', as: 'reminderLogs' });
ReminderLog.belongsTo(Invoice, { foreignKey: 'invoice_id', as: 'invoice' });

// Payment associations
Payment.hasOne(Installment, { foreignKey: 'payment_id', as: 'installment' });

// Team associations
User.hasMany(TeamMember, { foreignKey: 'owner_id', as: 'teamMembers', onDelete: 'CASCADE' });
TeamMember.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });
TeamMember.belongsTo(User, { foreignKey: 'user_id', as: 'member' });

// Expense associations
Expense.belongsTo(Client, { foreignKey: 'client_id', as: 'client' });
Client.hasMany(Expense, { foreignKey: 'client_id', as: 'expenses' });

module.exports = {
  User,
  BusinessProfile,
  Client,
  Invoice,
  InvoiceItem,
  Payment,
  Installment,
  LateFeeRule,
  Expense,
  Subscription,
  TeamMember,
  ReminderLog,
  Notification,
};
