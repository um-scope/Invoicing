export interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  avatar?: string;
  email_verified: boolean;
  is_active: boolean;
  last_login_at?: string;
  notification_preferences?: Record<string, boolean>;
  subscription?: Subscription;
  businessProfile?: BusinessProfile;
}

export interface BusinessProfile {
  id: string;
  user_id: string;
  business_name: string;
  business_type?: string;
  logo?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  country: string;
  vat_enabled: boolean;
  vat_number?: string;
  vat_rate: number;
  currency: string;
  invoice_prefix: string;
  invoice_counter: number;
  invoice_due_days: number;
  bank_name?: string;
  bank_account_name?: string;
  bank_account_number?: string;
  bank_sort_code?: string;
  invoice_terms?: string;
  invoice_footer?: string;
  primary_color: string;
  secondary_color: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  address?: string;
  city?: string;
  state?: string;
  country: string;
  notes?: string;
  payment_behavior: 'on_time' | 'sometimes_late' | 'usually_late' | 'new';
  total_invoiced: number;
  total_paid: number;
  outstanding_balance: number;
  is_active: boolean;
  created_at: string;
}

export interface InvoiceItem {
  id?: string;
  invoice_id?: string;
  description: string;
  quantity: number;
  unit_price: number;
  unit?: string;
  total: number;
  sort_order?: number;
}

export type InvoiceStatus = 'draft' | 'sent' | 'viewed' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled';

export interface Invoice {
  id: string;
  user_id: string;
  client_id: string;
  invoice_number: string;
  public_token: string;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string;
  subtotal: number;
  discount_type?: 'percentage' | 'fixed';
  discount_value?: number;
  discount_amount: number;
  vat_rate: number;
  vat_amount: number;
  total: number;
  amount_paid: number;
  balance_due: number;
  currency: string;
  notes?: string;
  terms?: string;
  payment_link?: string;
  payment_reference?: string;
  payment_provider?: string;
  is_recurring: boolean;
  recurring_frequency?: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  late_fee_applied: boolean;
  late_fee_amount: number;
  installments_enabled: boolean;
  viewed_at?: string;
  sent_at?: string;
  paid_at?: string;
  created_at: string;
  client?: Client;
  items?: InvoiceItem[];
  payments?: Payment[];
}

export interface Payment {
  id: string;
  invoice_id: string;
  user_id: string;
  client_id: string;
  amount: number;
  currency: string;
  provider: string;
  provider_reference?: string;
  status: 'pending' | 'success' | 'failed' | 'reversed';
  payment_type: 'full' | 'partial' | 'installment';
  payment_date: string;
  notes?: string;
  receipt_url?: string;
  is_manual: boolean;
  invoice?: Invoice;
  client?: Client;
}

export interface Expense {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  currency: string;
  category: string;
  description?: string;
  receipt_url?: string;
  expense_date: string;
  vendor?: string;
  is_billable: boolean;
  tax_deductible: boolean;
  client_id?: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan: 'free' | 'pro' | 'business';
  status: 'active' | 'cancelled' | 'expired' | 'past_due' | 'trialing';
  billing_cycle: 'monthly' | 'yearly';
  amount: number;
  invoice_limit: number | null;
  features: {
    payment_links: boolean;
    installments: boolean;
    late_fees: boolean;
    whatsapp_reminders: boolean;
    recurring_invoices: boolean;
    expense_tracking: boolean;
    team_accounts: boolean;
    advanced_reports: boolean;
  };
  starts_at?: string;
  ends_at?: string;
}

export interface DashboardData {
  summary: {
    monthly_invoiced: number;
    monthly_paid: number;
    outstanding: number;
    overdue_count: number;
    total_clients: number;
    monthly_expenses: number;
    monthly_profit: number;
    profit_margin: number;
  };
  revenue_trend: Array<{ month: number; year: number; total: number }>;
  expense_trend: Array<{ month: number; year: number; total: number }>;
  status_breakdown: Array<{ status: string; count: number; total: number }>;
  recent_invoices: Invoice[];
  top_clients: Array<{ client: Client; total_paid: number }>;
  late_payer_insights: Client[];
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: { total: number; page: number; limit: number; pages: number };
}

export interface TeamMember {
  id: string;
  owner_id: string;
  user_id?: string;
  email: string;
  role: 'owner' | 'accountant' | 'staff' | 'viewer';
  permissions: Record<string, Record<string, boolean>>;
  status: 'pending' | 'active' | 'inactive';
  joined_at?: string;
  member?: User;
}
