const { Op, fn, col, literal } = require('sequelize');
const { sequelize } = require('../config/database');
const { Expense } = require('../models');
const { AppError } = require('../middleware/errorHandler');
const path = require('path');

exports.getAll = async (req, res) => {
  const { page = 1, limit = 20, category, date_from, date_to, sort = 'expense_date', order = 'DESC' } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const where = { user_id: req.userId };
  if (category) where.category = category;
  if (date_from || date_to) {
    where.expense_date = {};
    if (date_from) where.expense_date[Op.gte] = date_from;
    if (date_to) where.expense_date[Op.lte] = date_to;
  }

  const { count, rows } = await Expense.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset,
    order: [[sort, order]],
  });

  // Calculate totals
  const totals = await Expense.findAll({
    where,
    attributes: [
      [fn('SUM', col('amount')), 'total'],
      [fn('COUNT', col('id')), 'count'],
    ],
    raw: true,
  });

  res.json({
    success: true,
    data: rows,
    summary: { total: parseFloat(totals[0]?.total || 0), count: parseInt(totals[0]?.count || 0) },
    meta: { total: count, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(count / limit) },
  });
};

exports.getOne = async (req, res) => {
  const expense = await Expense.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!expense) throw new AppError('Expense not found', 404);
  res.json({ success: true, data: expense });
};

exports.create = async (req, res) => {
  const { title, amount, category, description, expense_date, vendor, is_billable, client_id, tax_deductible } = req.body;
  const expense = await Expense.create({
    user_id: req.userId,
    title,
    amount,
    category: category || 'other',
    description,
    expense_date: expense_date || new Date(),
    vendor,
    is_billable: is_billable || false,
    client_id: client_id || null,
    tax_deductible: tax_deductible || false,
    receipt_url: req.file ? `/uploads/receipts/${req.file.filename}` : null,
  });
  res.status(201).json({ success: true, message: 'Expense recorded', data: expense });
};

exports.update = async (req, res) => {
  const expense = await Expense.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!expense) throw new AppError('Expense not found', 404);

  const { title, amount, category, description, expense_date, vendor, is_billable, tax_deductible } = req.body;
  await expense.update({
    title, amount, category, description, expense_date, vendor, is_billable, tax_deductible,
    receipt_url: req.file ? `/uploads/receipts/${req.file.filename}` : expense.receipt_url,
  });

  res.json({ success: true, message: 'Expense updated', data: expense });
};

exports.delete = async (req, res) => {
  const expense = await Expense.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!expense) throw new AppError('Expense not found', 404);
  await expense.destroy();
  res.json({ success: true, message: 'Expense deleted' });
};

exports.getSummary = async (req, res) => {
  const { year = new Date().getFullYear(), month } = req.query;

  const where = { user_id: req.userId };
  if (month) {
    where.expense_date = {
      [Op.between]: [
        `${year}-${String(month).padStart(2, '0')}-01`,
        `${year}-${String(month).padStart(2, '0')}-31`,
      ],
    };
  } else {
    where.expense_date = { [Op.between]: [`${year}-01-01`, `${year}-12-31`] };
  }

  const byCategory = await Expense.findAll({
    where,
    attributes: ['category', [fn('SUM', col('amount')), 'total'], [fn('COUNT', col('id')), 'count']],
    group: ['category'],
    raw: true,
  });

  const monthly = await Expense.findAll({
    where: { user_id: req.userId, expense_date: { [Op.between]: [`${year}-01-01`, `${year}-12-31`] } },
    attributes: [
      [fn('MONTH', col('expense_date')), 'month'],
      [fn('SUM', col('amount')), 'total'],
    ],
    group: [fn('MONTH', col('expense_date'))],
    order: [[fn('MONTH', col('expense_date')), 'ASC']],
    raw: true,
  });

  res.json({ success: true, data: { by_category: byCategory, monthly } });
};
