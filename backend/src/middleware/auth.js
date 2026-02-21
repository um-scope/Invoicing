const jwt = require('jsonwebtoken');
const { User, Subscription, TeamMember } = require('../models');
const logger = require('../utils/logger');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access token required' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findByPk(decoded.id, {
      include: [
        { association: 'subscription' },
        { association: 'businessProfile' },
      ],
    });

    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: 'User not found or inactive' });
    }

    req.user = user;
    req.userId = user.id;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired' });
    }
    logger.error('Auth middleware error:', error);
    return res.status(500).json({ success: false, message: 'Authentication failed' });
  }
};

const requirePlan = (...plans) => {
  return (req, res, next) => {
    const subscription = req.user?.subscription;
    const currentPlan = subscription?.plan || 'free';

    if (!plans.includes(currentPlan)) {
      return res.status(403).json({
        success: false,
        message: `This feature requires a ${plans.join(' or ')} plan`,
        upgrade_required: true,
        required_plans: plans,
        current_plan: currentPlan,
      });
    }
    next();
  };
};

const requireFeature = (feature) => {
  return (req, res, next) => {
    const subscription = req.user?.subscription;
    const features = subscription?.features || {};

    if (!features[feature]) {
      return res.status(403).json({
        success: false,
        message: `Your current plan doesn't include this feature`,
        feature,
        upgrade_required: true,
      });
    }
    next();
  };
};

const checkInvoiceLimit = async (req, res, next) => {
  try {
    const { Invoice } = require('../models');
    const subscription = req.user?.subscription;
    const limit = subscription?.invoice_limit || 5;
    const plan = subscription?.plan || 'free';

    if (plan !== 'free') return next(); // unlimited for paid plans

    const count = await Invoice.count({ where: { user_id: req.userId } });
    if (count >= limit) {
      return res.status(403).json({
        success: false,
        message: `Free plan limit reached (${limit} invoices). Please upgrade.`,
        upgrade_required: true,
        current_count: count,
        limit,
      });
    }
    next();
  } catch (error) {
    next(error);
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);
    if (user) {
      req.user = user;
      req.userId = user.id;
    }
    next();
  } catch {
    next();
  }
};

module.exports = { authenticate, requirePlan, requireFeature, checkInvoiceLimit, optionalAuth };
