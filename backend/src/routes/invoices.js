const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const invoiceController = require('../controllers/invoiceController');
const { authenticate, checkInvoiceLimit, requireFeature } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');
const { uploadProof } = require('../middleware/upload');

// Public routes
router.get('/public/:token', invoiceController.getPublic);

// Protected routes
router.use(authenticate);

router.get('/', invoiceController.getAll);
router.get('/:id', invoiceController.getOne);
router.get('/:id/pdf', invoiceController.downloadPdf);

router.post('/',
  checkInvoiceLimit,
  [
    body('client_id').isUUID(),
    body('due_date').isDate(),
    body('items').isArray({ min: 1 }),
    body('items.*.description').notEmpty(),
    body('items.*.quantity').isNumeric().isFloat({ min: 0.01 }),
    body('items.*.unit_price').isNumeric().isFloat({ min: 0 }),
  ],
  validateRequest,
  invoiceController.create
);

router.put('/:id', invoiceController.update);
router.delete('/:id', invoiceController.delete);
router.post('/:id/send', invoiceController.send);
router.post('/:id/duplicate', invoiceController.duplicate);

router.post('/:id/pay',
  uploadProof,
  invoiceController.markPaid
);

router.post('/:id/payment-link',
  requireFeature('payment_links'),
  invoiceController.generatePaymentLink
);

module.exports = router;
