const express = require('express');
const router = express.Router();
const { body, query, param } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');

// Register
router.post('/register',
  [
    body('first_name').trim().notEmpty().isLength({ min: 2 }),
    body('last_name').trim().notEmpty().isLength({ min: 2 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  ],
  validateRequest,
  authController.register
);

// Login
router.post('/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  validateRequest,
  authController.login
);

// Google OAuth
router.post('/google', authController.googleCallback);

// Verify Email
router.get('/verify-email', authController.verifyEmail);

// Forgot Password
router.post('/forgot-password',
  [body('email').isEmail().normalizeEmail()],
  validateRequest,
  authController.forgotPassword
);

// Reset Password
router.post('/reset-password',
  [
    body('token').notEmpty(),
    body('password').isLength({ min: 8 }),
  ],
  validateRequest,
  authController.resetPassword
);

// Refresh Token
router.post('/refresh', authController.refreshToken);

// Protected routes
router.use(authenticate);
router.get('/me', authController.getMe);
router.put('/me', authController.updateMe);
router.post('/change-password',
  [
    body('new_password').isLength({ min: 8 }),
  ],
  validateRequest,
  authController.changePassword
);
router.post('/logout', authController.logout);

module.exports = router;
