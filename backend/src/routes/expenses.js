const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const expenseController = require('../controllers/expenseController');
const { authenticate, requireFeature } = require('../middleware/auth');
const { uploadReceipt } = require('../middleware/upload');
const { validateRequest } = require('../middleware/errorHandler');

router.use(authenticate);

router.get('/', expenseController.getAll);
router.get('/summary', expenseController.getSummary);
router.get('/:id', expenseController.getOne);

router.post('/',
  uploadReceipt,
  [
    body('title').trim().notEmpty(),
    body('amount').isNumeric().isFloat({ min: 0.01 }),
    body('expense_date').optional().isDate(),
  ],
  validateRequest,
  expenseController.create
);

router.put('/:id', uploadReceipt, expenseController.update);
router.delete('/:id', expenseController.delete);

module.exports = router;
