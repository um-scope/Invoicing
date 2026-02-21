const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { User, BusinessProfile, Subscription } = require('../models');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');
const { AppError } = require('../middleware/errorHandler');

const signToken = (id, secret = process.env.JWT_SECRET, expiresIn = process.env.JWT_EXPIRES_IN || '7d') => {
  return jwt.sign({ id }, secret, { expiresIn });
};

const signRefreshToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
};

const createUserWithDefaults = async (userData) => {
  const user = await User.create(userData);

  // Create default business profile
  await BusinessProfile.create({
    user_id: user.id,
    business_name: `${userData.first_name}'s Business`,
    currency: 'NGN',
    vat_rate: 7.5,
  });

  // Create free subscription
  await Subscription.create({
    user_id: user.id,
    plan: 'free',
    status: 'active',
    invoice_limit: 5,
    starts_at: new Date(),
    features: {
      payment_links: false,
      installments: false,
      late_fees: false,
      whatsapp_reminders: false,
      recurring_invoices: false,
      expense_tracking: false,
      team_accounts: false,
      advanced_reports: false,
    },
  });

  return user;
};

exports.register = async (req, res) => {
  const { first_name, last_name, email, password, phone } = req.body;

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    throw new AppError('Email already registered', 409);
  }

  const verificationToken = uuidv4();
  const user = await createUserWithDefaults({
    first_name,
    last_name,
    email,
    password,
    phone,
    verification_token: verificationToken,
  });

  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
  await emailService.sendWelcome({ email, firstName: first_name, verificationUrl });

  const token = signToken(user.id);
  const refreshToken = signRefreshToken(user.id);

  logger.info(`New user registered: ${email}`);

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please verify your email.',
    token,
    refresh_token: refreshToken,
    user: user.toJSON(),
  });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({
    where: { email },
    include: [{ association: 'subscription' }, { association: 'businessProfile' }],
  });

  if (!user || !user.is_active) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.password) {
    throw new AppError('This account uses Google login. Please sign in with Google.', 400);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new AppError('Invalid email or password', 401);

  await user.update({ last_login_at: new Date() });

  const token = signToken(user.id);
  const refreshToken = signRefreshToken(user.id);

  logger.info(`User logged in: ${email}`);

  res.json({
    success: true,
    message: 'Login successful',
    token,
    refresh_token: refreshToken,
    user: user.toJSON(),
  });
};

exports.googleCallback = async (req, res) => {
  try {
    const { access_token, id_token } = req.body;

    // Verify with Google
    const googleRes = await require('axios').get(
      `https://www.googleapis.com/oauth2/v3/userinfo`,
      { headers: { Authorization: `Bearer ${access_token}` } }
    );

    const { sub: googleId, email, given_name, family_name, picture } = googleRes.data;

    let user = await User.findOne({
      where: { email },
      include: [{ association: 'subscription' }, { association: 'businessProfile' }],
    });

    if (!user) {
      user = await createUserWithDefaults({
        first_name: given_name || 'User',
        last_name: family_name || '',
        email,
        google_id: googleId,
        avatar: picture,
        email_verified: true,
        email_verified_at: new Date(),
      });
      user = await User.findByPk(user.id, {
        include: [{ association: 'subscription' }, { association: 'businessProfile' }],
      });
    } else if (!user.google_id) {
      await user.update({ google_id: googleId, avatar: picture || user.avatar });
    }

    await user.update({ last_login_at: new Date() });
    const token = signToken(user.id);
    const refreshToken = signRefreshToken(user.id);

    res.json({ success: true, token, refresh_token: refreshToken, user: user.toJSON() });
  } catch (error) {
    logger.error('Google OAuth error:', error.message);
    throw new AppError('Google authentication failed', 400);
  }
};

exports.verifyEmail = async (req, res) => {
  const { token } = req.query;
  const user = await User.findOne({ where: { verification_token: token } });

  if (!user) throw new AppError('Invalid or expired verification token', 400);

  await user.update({
    email_verified: true,
    email_verified_at: new Date(),
    verification_token: null,
  });

  res.json({ success: true, message: 'Email verified successfully' });
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ where: { email } });

  // Always return success (don't reveal if email exists)
  if (!user) {
    return res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetExpires = new Date(Date.now() + 3600000); // 1 hour

  await user.update({
    reset_password_token: resetToken,
    reset_password_expires: resetExpires,
  });

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  await emailService.sendPasswordReset({ email, firstName: user.first_name, resetUrl });

  res.json({ success: true, message: 'Password reset link sent to your email' });
};

exports.resetPassword = async (req, res) => {
  const { token, password } = req.body;

  const user = await User.findOne({
    where: { reset_password_token: token },
  });

  if (!user || !user.reset_password_expires || user.reset_password_expires < new Date()) {
    throw new AppError('Invalid or expired reset token', 400);
  }

  await user.update({
    password,
    reset_password_token: null,
    reset_password_expires: null,
  });

  res.json({ success: true, message: 'Password reset successful. Please login.' });
};

exports.refreshToken = async (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) throw new AppError('Refresh token required', 400);

  const decoded = jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET);
  const user = await User.findByPk(decoded.id);
  if (!user || !user.is_active) throw new AppError('Invalid refresh token', 401);

  const token = signToken(user.id);
  res.json({ success: true, token });
};

exports.getMe = async (req, res) => {
  const user = await User.findByPk(req.userId, {
    include: [{ association: 'subscription' }, { association: 'businessProfile' }],
  });
  res.json({ success: true, data: user.toJSON() });
};

exports.updateMe = async (req, res) => {
  const { first_name, last_name, phone, notification_preferences } = req.body;
  await req.user.update({ first_name, last_name, phone, notification_preferences });
  res.json({ success: true, message: 'Profile updated', data: req.user.toJSON() });
};

exports.changePassword = async (req, res) => {
  const { current_password, new_password } = req.body;
  const user = await User.findByPk(req.userId);

  if (user.password) {
    const isMatch = await user.comparePassword(current_password);
    if (!isMatch) throw new AppError('Current password is incorrect', 400);
  }

  await user.update({ password: new_password });
  res.json({ success: true, message: 'Password changed successfully' });
};

exports.logout = async (req, res) => {
  // JWT is stateless; client should delete token
  res.json({ success: true, message: 'Logged out successfully' });
};
