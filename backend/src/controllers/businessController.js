const { BusinessProfile } = require('../models');
const { AppError } = require('../middleware/errorHandler');
const path = require('path');
const fs = require('fs');

exports.get = async (req, res) => {
  let profile = await BusinessProfile.findOne({ where: { user_id: req.userId } });
  if (!profile) {
    profile = await BusinessProfile.create({ user_id: req.userId, business_name: 'My Business' });
  }
  res.json({ success: true, data: profile });
};

exports.update = async (req, res) => {
  let profile = await BusinessProfile.findOne({ where: { user_id: req.userId } });
  if (!profile) {
    profile = await BusinessProfile.create({ user_id: req.userId, business_name: 'My Business' });
  }

  const {
    business_name, business_type, phone, email, website, address, city, state, country,
    vat_enabled, vat_number, vat_rate, currency, invoice_prefix, invoice_due_days,
    bank_name, bank_account_name, bank_account_number, bank_sort_code,
    invoice_terms, invoice_footer, primary_color, secondary_color,
  } = req.body;

  await profile.update({
    business_name, business_type, phone, email, website, address, city, state, country,
    vat_enabled, vat_number, vat_rate, currency, invoice_prefix, invoice_due_days,
    bank_name, bank_account_name, bank_account_number, bank_sort_code,
    invoice_terms, invoice_footer, primary_color, secondary_color,
  });

  res.json({ success: true, message: 'Business profile updated', data: profile });
};

exports.uploadLogo = async (req, res) => {
  if (!req.file) throw new AppError('No file uploaded', 400);

  let profile = await BusinessProfile.findOne({ where: { user_id: req.userId } });
  if (!profile) throw new AppError('Business profile not found', 404);

  // Delete old logo if exists
  if (profile.logo) {
    const oldPath = path.join(__dirname, '../../', profile.logo);
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }

  const logoUrl = `/uploads/logos/${req.file.filename}`;
  await profile.update({ logo: logoUrl });

  res.json({ success: true, message: 'Logo uploaded', data: { logo: logoUrl } });
};
