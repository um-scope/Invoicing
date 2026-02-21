const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', dashboardController.getDashboard);
router.get('/reports/revenue', dashboardController.getRevenueReport);
router.get('/reports/invoices', dashboardController.getInvoiceReport);

module.exports = router;
