import api from '@/lib/api';
import type { DashboardData, Invoice, Client, Payment, Expense, PaginatedResponse } from '@/types';

// ─── Dashboard ────────────────────────────────────────────────────────
export const getDashboard = () =>
  api.get<{ success: boolean; data: DashboardData }>('/dashboard');

export const getRevenueReport = (year?: number) =>
  api.get('/dashboard/reports/revenue', { params: { year } });

// ─── Invoices ─────────────────────────────────────────────────────────
export const getInvoices = (params?: Record<string, unknown>) =>
  api.get<PaginatedResponse<Invoice>>('/invoices', { params });

export const getInvoice = (id: string) =>
  api.get<{ success: boolean; data: Invoice }>(`/invoices/${id}`);

export const getPublicInvoice = (token: string) =>
  api.get<{ success: boolean; data: Invoice }>(`/invoices/public/${token}`);

export const createInvoice = (data: Partial<Invoice>) =>
  api.post<{ success: boolean; data: Invoice }>('/invoices', data);

export const updateInvoice = (id: string, data: Partial<Invoice>) =>
  api.put<{ success: boolean; data: Invoice }>(`/invoices/${id}`, data);

export const deleteInvoice = (id: string) =>
  api.delete(`/invoices/${id}`);

export const sendInvoice = (id: string) =>
  api.post(`/invoices/${id}/send`);

export const duplicateInvoice = (id: string) =>
  api.post<{ success: boolean; data: Invoice }>(`/invoices/${id}/duplicate`);

export const generatePaymentLink = (id: string, provider: string) =>
  api.post<{ success: boolean; data: { payment_link: string } }>(`/invoices/${id}/payment-link`, { provider });

export const markInvoicePaid = (id: string, data: FormData | Record<string, unknown>) =>
  api.post(`/invoices/${id}/pay`, data);

export const downloadInvoicePdf = (id: string) =>
  api.get(`/invoices/${id}/pdf`, { responseType: 'blob' });

// ─── Clients ──────────────────────────────────────────────────────────
export const getClients = (params?: Record<string, unknown>) =>
  api.get<PaginatedResponse<Client>>('/clients', { params });

export const getClient = (id: string) =>
  api.get<{ success: boolean; data: Client }>(`/clients/${id}`);

export const createClient = (data: Partial<Client>) =>
  api.post<{ success: boolean; data: Client }>('/clients', data);

export const updateClient = (id: string, data: Partial<Client>) =>
  api.put<{ success: boolean; data: Client }>(`/clients/${id}`, data);

export const deleteClient = (id: string) =>
  api.delete(`/clients/${id}`);

export const getClientStats = (id: string) =>
  api.get(`/clients/${id}/stats`);

// ─── Payments ────────────────────────────────────────────────────────
export const getPayments = (params?: Record<string, unknown>) =>
  api.get<PaginatedResponse<Payment>>('/payments', { params });

export const verifyPayment = (reference: string, provider: string) =>
  api.get('/payments/verify', { params: { reference, provider } });

export const getInstallments = (invoiceId: string) =>
  api.get(`/payments/installments/${invoiceId}`);

export const createInstallmentPlan = (invoiceId: string, installments: unknown[]) =>
  api.post(`/payments/installments/${invoiceId}`, { installments });

// ─── Expenses ────────────────────────────────────────────────────────
export const getExpenses = (params?: Record<string, unknown>) =>
  api.get<PaginatedResponse<Expense>>('/expenses', { params });

export const getExpense = (id: string) =>
  api.get(`/expenses/${id}`);

export const createExpense = (data: FormData | Partial<Expense>) =>
  api.post('/expenses', data);

export const updateExpense = (id: string, data: Partial<Expense>) =>
  api.put(`/expenses/${id}`, data);

export const deleteExpense = (id: string) =>
  api.delete(`/expenses/${id}`);

export const getExpenseSummary = (params?: Record<string, unknown>) =>
  api.get('/expenses/summary', { params });

// ─── Settings & Business ─────────────────────────────────────────────
export const getBusinessProfile = () =>
  api.get('/settings/profile');

export const updateBusinessProfile = (data: Record<string, unknown>) =>
  api.put('/settings/profile', data);

export const uploadLogo = (data: FormData) =>
  api.post('/settings/profile/logo', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

// ─── Notifications ────────────────────────────────────────────────────
export const getNotifications = (params?: Record<string, unknown>) =>
  api.get('/settings/notifications', { params });

export const markNotificationRead = (id: string) =>
  api.put(`/settings/notifications/${id}/read`);

// ─── Team ─────────────────────────────────────────────────────────────
export const getTeam = () => api.get('/settings/team');

export const inviteTeamMember = (data: Record<string, unknown>) =>
  api.post('/settings/team/invite', data);

export const removeTeamMember = (id: string) =>
  api.delete(`/settings/team/${id}`);

// ─── Subscription ────────────────────────────────────────────────────
export const getSubscriptionPlans = () => api.get('/settings/subscription/plans');
export const getCurrentSubscription = () => api.get('/settings/subscription');
export const upgradeSubscription = (plan: string, billing_cycle: string) =>
  api.post('/settings/subscription/upgrade', { plan, billing_cycle });

// ─── Auth ─────────────────────────────────────────────────────────────
export const login = (email: string, password: string) =>
  api.post('/auth/login', { email, password });

export const register = (data: Record<string, string>) =>
  api.post('/auth/register', data);

export const logout = () => api.post('/auth/logout');

export const getMe = () => api.get('/auth/me');

export const forgotPassword = (email: string) =>
  api.post('/auth/forgot-password', { email });

export const resetPassword = (token: string, password: string) =>
  api.post('/auth/reset-password', { token, password });

export const changePassword = (current_password: string, new_password: string) =>
  api.post('/auth/change-password', { current_password, new_password });

// ─── Late Fee Rules ───────────────────────────────────────────────────
export const getLateFeeRules = () => api.get('/settings/late-fee-rules');
export const createLateFeeRule = (data: Record<string, unknown>) =>
  api.post('/settings/late-fee-rules', data);

// ─── Reminders ───────────────────────────────────────────────────────
export const sendManualReminder = (invoiceId: string, channels: string[]) =>
  api.post(`/settings/invoices/${invoiceId}/remind`, { channels });

export const applyLateFee = (invoiceId: string, ruleId: string) =>
  api.post(`/settings/invoices/${invoiceId}/late-fee`, { rule_id: ruleId });
