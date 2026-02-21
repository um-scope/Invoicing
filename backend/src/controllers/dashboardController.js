const { Op, fn, col, literal } = require('sequelize');
const { sequelize } = require('../config/database');
const { Invoice, Payment, Expense, Client } = require('../models');
const { AppError } = require('../middleware/errorHandler');

exports.getDashboard = async (req, res) => {
  const userId = req.userId;
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const [
    monthlyInvoiced,
    monthlyPaid,
    outstanding,
    overdue,
    totalClients,
    recentInvoices,
  ] = await Promise.all([
    // Total invoiced this month
    Invoice.sum('total', {
      where: {
        user_id: userId,
        issue_date: { [Op.between]: [startOfMonth, endOfMonth] },
        status: { [Op.not]: 'cancelled' },
      },
    }),
    // Total paid this month
    Payment.sum('amount', {
      where: {
        user_id: userId,
        payment_date: { [Op.between]: [startOfMonth, endOfMonth] },
        status: 'success',
      },
    }),
    // Outstanding (sent + partially_paid)
    Invoice.sum('balance_due', {
      where: {
        user_id: userId,
        status: { [Op.in]: ['sent', 'viewed', 'partially_paid'] },
      },
    }),
    // Overdue count
    Invoice.count({
      where: {
        user_id: userId,
        status: { [Op.in]: ['sent', 'viewed', 'partially_paid'] },
        due_date: { [Op.lt]: now },
      },
    }),
    // Total clients
    Client.count({ where: { user_id: userId } }),
    // Recent invoices
    Invoice.findAll({
      where: { user_id: userId },
      include: [{ model: Client, as: 'client', attributes: ['id', 'name'] }],
      limit: 5,
      order: [['created_at', 'DESC']],
    }),
  ]);

  // Revenue trend (last 6 months)
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const revenueTrend = await Payment.findAll({
    where: {
      user_id: userId,
      status: 'success',
      payment_date: { [Op.gte]: sixMonthsAgo },
    },
    attributes: [
      [fn('YEAR', col('payment_date')), 'year'],
      [fn('MONTH', col('payment_date')), 'month'],
      [fn('SUM', col('amount')), 'total'],
    ],
    group: [fn('YEAR', col('payment_date')), fn('MONTH', col('payment_date'))],
    order: [
      [fn('YEAR', col('payment_date')), 'ASC'],
      [fn('MONTH', col('payment_date')), 'ASC'],
    ],
    raw: true,
  });

  // Expense trend (last 6 months)
  const expenseTrend = await Expense.findAll({
    where: {
      user_id: userId,
      expense_date: { [Op.gte]: sixMonthsAgo },
    },
    attributes: [
      [fn('YEAR', col('expense_date')), 'year'],
      [fn('MONTH', col('expense_date')), 'month'],
      [fn('SUM', col('amount')), 'total'],
    ],
    group: [fn('YEAR', col('expense_date')), fn('MONTH', col('expense_date'))],
    order: [
      [fn('YEAR', col('expense_date')), 'ASC'],
      [fn('MONTH', col('expense_date')), 'ASC'],
    ],
    raw: true,
  });

  // Monthly expense total
  const monthlyExpenses = await Expense.sum('amount', {
    where: {
      user_id: userId,
      expense_date: { [Op.between]: [startOfMonth, endOfMonth] },
    },
  });

  // Top clients
  const topClients = await Payment.findAll({
    where: { user_id: userId, status: 'success' },
    attributes: ['client_id', [fn('SUM', col('amount')), 'total_paid']],
    include: [{ model: Client, as: 'client', attributes: ['id', 'name', 'email'] }],
    group: ['client_id', 'client.id', 'client.name', 'client.email'],
    order: [[fn('SUM', col('amount')), 'DESC']],
    limit: 5,
    raw: false,
  });

  // Invoice status breakdown
  const statusBreakdown = await Invoice.findAll({
    where: { user_id: userId },
    attributes: ['status', [fn('COUNT', col('id')), 'count'], [fn('SUM', col('total')), 'total']],
    group: ['status'],
    raw: true,
  });

  // Late payers
  const latePayerInsights = await Client.findAll({
    where: { user_id: userId, payment_behavior: { [Op.in]: ['sometimes_late', 'usually_late'] } },
    attributes: ['id', 'name', 'email', 'payment_behavior', 'outstanding_balance'],
    limit: 5,
    order: [['outstanding_balance', 'DESC']],
  });

  const totalMonthlyRevenue = parseFloat(monthlyPaid || 0);
  const totalMonthlyExpenses = parseFloat(monthlyExpenses || 0);
  const monthlyProfit = totalMonthlyRevenue - totalMonthlyExpenses;

  res.json({
    success: true,
    data: {
      summary: {
        monthly_invoiced: parseFloat(monthlyInvoiced || 0),
        monthly_paid: totalMonthlyRevenue,
        outstanding: parseFloat(outstanding || 0),
        overdue_count: overdue,
        total_clients: totalClients,
        monthly_expenses: totalMonthlyExpenses,
        monthly_profit: monthlyProfit,
        profit_margin: totalMonthlyRevenue > 0 ? ((monthlyProfit / totalMonthlyRevenue) * 100).toFixed(1) : 0,
      },
      revenue_trend: revenueTrend,
      expense_trend: expenseTrend,
      status_breakdown: statusBreakdown,
      recent_invoices: recentInvoices,
      top_clients: topClients,
      late_payer_insights: latePayerInsights,
    },
  });
};

exports.getRevenueReport = async (req, res) => {
  const { year = new Date().getFullYear() } = req.query;
  const userId = req.userId;

  const monthly = await Payment.findAll({
    where: {
      user_id: userId,
      status: 'success',
      payment_date: { [Op.between]: [`${year}-01-01`, `${year}-12-31`] },
    },
    attributes: [
      [fn('MONTH', col('payment_date')), 'month'],
      [fn('SUM', col('amount')), 'revenue'],
      [fn('COUNT', col('id')), 'transactions'],
    ],
    group: [fn('MONTH', col('payment_date'))],
    order: [[fn('MONTH', col('payment_date')), 'ASC']],
    raw: true,
  });

  const expenses = await Expense.findAll({
    where: {
      user_id: userId,
      expense_date: { [Op.between]: [`${year}-01-01`, `${year}-12-31`] },
    },
    attributes: [
      [fn('MONTH', col('expense_date')), 'month'],
      [fn('SUM', col('amount')), 'expenses'],
    ],
    group: [fn('MONTH', col('expense_date'))],
    order: [[fn('MONTH', col('expense_date')), 'ASC']],
    raw: true,
  });

  const months = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1;
    const rev = monthly.find(r => parseInt(r.month) === m);
    const exp = expenses.find(e => parseInt(e.month) === m);
    const revenue = parseFloat(rev?.revenue || 0);
    const expense = parseFloat(exp?.expenses || 0);
    return {
      month: m,
      month_name: new Date(year, i).toLocaleString('en-NG', { month: 'short' }),
      revenue,
      expenses: expense,
      profit: revenue - expense,
    };
  });

  const totals = months.reduce(
    (acc, m) => ({ revenue: acc.revenue + m.revenue, expenses: acc.expenses + m.expenses, profit: acc.profit + m.profit }),
    { revenue: 0, expenses: 0, profit: 0 }
  );

  res.json({ success: true, data: { months, totals, year } });
};

exports.getInvoiceReport = async (req, res) => {
  const { year = new Date().getFullYear(), month } = req.query;
  const userId = req.userId;

  const where = {
    user_id: userId,
    issue_date: month
      ? { [Op.between]: [`${year}-${String(month).padStart(2, '0')}-01`, `${year}-${String(month).padStart(2, '0')}-31`] }
      : { [Op.between]: [`${year}-01-01`, `${year}-12-31`] },
  };

  const invoices = await Invoice.findAll({ where, include: [{ model: Client, as: 'client', attributes: ['id', 'name'] }] });

  const stats = invoices.reduce((acc, inv) => {
    acc[inv.status] = (acc[inv.status] || 0) + 1;
    acc.total_amount = (acc.total_amount || 0) + parseFloat(inv.total);
    acc.paid_amount = (acc.paid_amount || 0) + parseFloat(inv.amount_paid);
    return acc;
  }, {});

  res.json({ success: true, data: { stats, invoices: invoices.slice(0, 50), year } });
};
