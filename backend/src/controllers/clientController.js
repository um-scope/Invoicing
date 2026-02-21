const { Op } = require('sequelize');
const { Client, Invoice, Payment } = require('../models');
const { AppError } = require('../middleware/errorHandler');

exports.getAll = async (req, res) => {
  const { page = 1, limit = 20, search, sort = 'created_at', order = 'DESC' } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const where = { user_id: req.userId };
  if (search) {
    where[Op.or] = [
      { name: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
      { company: { [Op.like]: `%${search}%` } },
      { phone: { [Op.like]: `%${search}%` } },
    ];
  }

  const { count, rows } = await Client.findAndCountAll({
    where,
    limit: parseInt(limit),
    offset,
    order: [[sort, order]],
  });

  res.json({
    success: true,
    data: rows,
    meta: { total: count, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(count / limit) },
  });
};

exports.getOne = async (req, res) => {
  const client = await Client.findOne({
    where: { id: req.params.id, user_id: req.userId },
    include: [
      {
        model: Invoice,
        as: 'invoices',
        limit: 5,
        order: [['created_at', 'DESC']],
      },
    ],
  });
  if (!client) throw new AppError('Client not found', 404);
  res.json({ success: true, data: client });
};

exports.create = async (req, res) => {
  const { name, email, phone, company, address, city, state, country, tax_id, notes } = req.body;
  const client = await Client.create({
    user_id: req.userId,
    name, email, phone, company, address, city, state, country, tax_id, notes,
  });
  res.status(201).json({ success: true, message: 'Client created', data: client });
};

exports.update = async (req, res) => {
  const client = await Client.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!client) throw new AppError('Client not found', 404);

  const { name, email, phone, company, address, city, state, country, tax_id, notes, is_active } = req.body;
  await client.update({ name, email, phone, company, address, city, state, country, tax_id, notes, is_active });

  res.json({ success: true, message: 'Client updated', data: client });
};

exports.delete = async (req, res) => {
  const client = await Client.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!client) throw new AppError('Client not found', 404);

  // Check for outstanding invoices
  const outstanding = await Invoice.count({
    where: { client_id: client.id, status: { [Op.in]: ['sent', 'partially_paid', 'overdue'] } },
  });
  if (outstanding > 0) {
    throw new AppError(`Cannot delete client with ${outstanding} outstanding invoice(s)`, 400);
  }

  await client.destroy();
  res.json({ success: true, message: 'Client deleted' });
};

exports.getStats = async (req, res) => {
  const client = await Client.findOne({ where: { id: req.params.id, user_id: req.userId } });
  if (!client) throw new AppError('Client not found', 404);

  const invoiceStats = await Invoice.findAll({
    where: { client_id: client.id },
    attributes: ['status'],
    raw: true,
  });

  const stats = invoiceStats.reduce((acc, inv) => {
    acc[inv.status] = (acc[inv.status] || 0) + 1;
    return acc;
  }, {});

  const totalPaid = await Payment.sum('amount', {
    where: { client_id: client.id, status: 'success' },
  }) || 0;

  res.json({
    success: true,
    data: {
      client,
      invoice_stats: stats,
      total_invoices: invoiceStats.length,
      total_paid: totalPaid,
      payment_behavior: client.payment_behavior,
    },
  });
};
