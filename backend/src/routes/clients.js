const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const clientController = require('../controllers/clientController');
const { authenticate } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');

router.use(authenticate);

router.get('/', clientController.getAll);
router.get('/:id', clientController.getOne);
router.get('/:id/stats', clientController.getStats);

router.post('/',
  [body('name').trim().notEmpty().isLength({ min: 2 })],
  validateRequest,
  clientController.create
);

router.put('/:id',
  [body('name').trim().notEmpty().isLength({ min: 2 })],
  validateRequest,
  clientController.update
);

router.delete('/:id', clientController.delete);

module.exports = router;
