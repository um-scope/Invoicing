const express = require('express');
const router = express.Router();
const businessController = require('../controllers/businessController');
const teamController = require('../controllers/teamController');
const subscriptionController = require('../controllers/subscriptionController');
const automationController = require('../controllers/automationController');
const { authenticate } = require('../middleware/auth');
const { uploadLogo } = require('../middleware/upload');

router.use(authenticate);

// Business Profile
router.get('/profile', businessController.get);
router.put('/profile', businessController.update);
router.post('/profile/logo', uploadLogo, businessController.uploadLogo);

// Team Management
router.get('/team', teamController.getTeam);
router.post('/team/invite', teamController.invite);
router.post('/team/accept', teamController.acceptInvite);
router.put('/team/:id', teamController.updateMember);
router.delete('/team/:id', teamController.removeMember);

// Subscriptions
router.get('/subscription/plans', subscriptionController.getPlans);
router.get('/subscription', subscriptionController.getCurrent);
router.post('/subscription/upgrade', subscriptionController.initializeUpgrade);
router.get('/subscription/callback', subscriptionController.handleUpgradeCallback);
router.post('/subscription/cancel', subscriptionController.cancel);

// Late Fee Rules
router.get('/late-fee-rules', automationController.getLateFeeRules);
router.post('/late-fee-rules', automationController.createLateFeeRule);
router.put('/late-fee-rules/:id', automationController.updateLateFeeRule);
router.delete('/late-fee-rules/:id', automationController.deleteLateFeeRule);

// Apply late fee to specific invoice
router.post('/invoices/:invoiceId/late-fee', automationController.applyLateFee);

// Reminders
router.get('/reminder-logs', automationController.getReminderLogs);
router.post('/invoices/:invoiceId/remind', automationController.sendManualReminder);

// Notifications
router.get('/notifications', automationController.getNotifications);
router.put('/notifications/:id/read', automationController.markNotificationRead);

module.exports = router;
