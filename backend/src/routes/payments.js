const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');

// Webhooks (no auth required - webhook signature validation instead)
router.post('/webhooks/paystack', express.raw({ type: 'application/json' }), paymentController.paystackWebhook);
router.post('/webhooks/flutterwave', paymentController.flutterwaveWebhook);

// Protected routes
router.use(authenticate);

router.get('/', paymentController.getAll);
router.get('/verify', paymentController.verifyPayment);

// Installments
router.get('/installments/:invoiceId', paymentController.getInstallments);
router.post('/installments/:invoiceId', paymentController.createInstallmentPlan);

module.exports = router;
