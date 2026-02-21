-- SmartInvoice Initial Database Schema
-- Created: 2026-02-21
-- =====================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ─────────────────────────────────────────
-- Users & Authentication
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(191) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  email_verified_at TIMESTAMP NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  avatar VARCHAR(500),
  role ENUM('owner','admin','staff') NOT NULL DEFAULT 'owner',
  status ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active',
  google_id VARCHAR(191),
  two_factor_secret VARCHAR(255),
  two_factor_enabled TINYINT(1) DEFAULT 0,
  last_login_at TIMESTAMP NULL,
  reset_token VARCHAR(255),
  reset_token_expires_at TIMESTAMP NULL,
  email_verification_token VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
-- Refresh Tokens
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  token VARCHAR(500) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  revoked_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_refresh_tokens_user (user_id),
  INDEX idx_refresh_tokens_token (token(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- Business Profiles
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS business_profiles (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  name VARCHAR(191) NOT NULL,
  email VARCHAR(191),
  phone VARCHAR(20),
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100) DEFAULT 'Nigeria',
  postal_code VARCHAR(20),
  website VARCHAR(255),
  logo VARCHAR(500),
  tax_id VARCHAR(100),
  rc_number VARCHAR(100),
  bank_name VARCHAR(191),
  bank_account_number VARCHAR(20),
  bank_account_name VARCHAR(191),
  default_currency VARCHAR(3) DEFAULT 'NGN',
  default_tax_rate DECIMAL(5,2) DEFAULT 7.50,
  default_payment_terms ENUM('due_on_receipt','net_7','net_14','net_30','net_60','net_90') DEFAULT 'net_30',
  invoice_prefix VARCHAR(20) DEFAULT 'INV',
  invoice_counter INT DEFAULT 1,
  invoice_footer TEXT,
  invoice_template ENUM('classic','modern','minimal','professional') DEFAULT 'professional',
  signature VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
-- Subscriptions
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscriptions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  plan ENUM('free','starter','professional','enterprise') NOT NULL DEFAULT 'free',
  billing_cycle ENUM('monthly','yearly') DEFAULT 'monthly',
  status ENUM('active','cancelled','expired','trial','past_due') DEFAULT 'active',
  amount BIGINT DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'NGN',
  paystack_customer_id VARCHAR(191),
  paystack_subscription_code VARCHAR(191),
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NULL,
  trial_ends_at TIMESTAMP NULL,
  cancelled_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_subscriptions_user (user_id),
  INDEX idx_subscriptions_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- Team Members
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS team_members (
  id CHAR(36) NOT NULL PRIMARY KEY,
  owner_user_id CHAR(36) NOT NULL,
  member_user_id CHAR(36),
  email VARCHAR(191) NOT NULL,
  name VARCHAR(191) NOT NULL,
  role ENUM('admin','staff','viewer') DEFAULT 'staff',
  status ENUM('active','invited','suspended') DEFAULT 'invited',
  invite_token VARCHAR(255),
  permissions JSON,
  joined_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_team_owner (owner_user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- Clients
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS clients (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(191) NOT NULL,
  email VARCHAR(191) NOT NULL,
  phone VARCHAR(20),
  company_name VARCHAR(191),
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100) DEFAULT 'Nigeria',
  postal_code VARCHAR(20),
  tax_id VARCHAR(100),
  currency VARCHAR(3) DEFAULT 'NGN',
  payment_terms ENUM('due_on_receipt','net_7','net_14','net_30','net_60','net_90') DEFAULT 'net_30',
  notes TEXT,
  status ENUM('active','inactive') DEFAULT 'active',
  portal_enabled TINYINT(1) DEFAULT 1,
  portal_password VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_clients_user (user_id),
  INDEX idx_clients_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
-- Invoices
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS invoices (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  client_id CHAR(36) NOT NULL,
  invoice_number VARCHAR(50) NOT NULL,
  status ENUM('draft','sent','viewed','partially_paid','paid','overdue','cancelled') DEFAULT 'draft',
  issue_date DATE NOT NULL,
  due_date DATE,
  currency VARCHAR(3) DEFAULT 'NGN',
  payment_terms ENUM('due_on_receipt','net_7','net_14','net_30','net_60','net_90') DEFAULT 'net_30',
  subtotal DECIMAL(15,2) DEFAULT 0.00,
  discount_type ENUM('percentage','fixed') DEFAULT 'percentage',
  discount_value DECIMAL(10,2) DEFAULT 0.00,
  discount_amount DECIMAL(15,2) DEFAULT 0.00,
  tax_rate DECIMAL(5,2) DEFAULT 7.50,
  tax_amount DECIMAL(15,2) DEFAULT 0.00,
  total_amount DECIMAL(15,2) DEFAULT 0.00,
  amount_paid DECIMAL(15,2) DEFAULT 0.00,
  balance_due DECIMAL(15,2) DEFAULT 0.00,
  notes TEXT,
  internal_notes TEXT,
  terms TEXT,
  footer TEXT,
  public_token VARCHAR(255) UNIQUE,
  public_url VARCHAR(500),
  pdf_url VARCHAR(500),
  viewed_at TIMESTAMP NULL,
  sent_at TIMESTAMP NULL,
  paid_at TIMESTAMP NULL,
  reminder_sent_at TIMESTAMP NULL,
  is_recurring TINYINT(1) DEFAULT 0,
  recurring_interval ENUM('weekly','monthly','quarterly','yearly') NULL,
  recurring_end_date DATE NULL,
  parent_invoice_id CHAR(36) NULL,
  template ENUM('classic','modern','minimal','professional') DEFAULT 'professional',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT,
  UNIQUE KEY uk_invoice_number_user (invoice_number, user_id),
  INDEX idx_invoices_user (user_id),
  INDEX idx_invoices_client (client_id),
  INDEX idx_invoices_status (status),
  INDEX idx_invoices_due_date (due_date),
  INDEX idx_invoices_public_token (public_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
-- Invoice Items
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS invoice_items (
  id CHAR(36) NOT NULL PRIMARY KEY,
  invoice_id CHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  quantity DECIMAL(10,3) DEFAULT 1.000,
  unit_price DECIMAL(15,2) NOT NULL,
  total DECIMAL(15,2) NOT NULL,
  tax_rate DECIMAL(5,2) DEFAULT 0.00,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  INDEX idx_items_invoice (invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
-- Payments
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  invoice_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'NGN',
  payment_method ENUM('bank_transfer','paystack','flutterwave','monnify','cash','cheque','crypto','other') NOT NULL,
  status ENUM('pending','successful','failed','refunded') DEFAULT 'successful',
  reference VARCHAR(255),
  gateway_reference VARCHAR(255),
  gateway_response JSON,
  payment_date DATETIME NOT NULL,
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_payments_invoice (invoice_id),
  INDEX idx_payments_user (user_id),
  INDEX idx_payments_reference (reference),
  INDEX idx_payments_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- Installment Plans
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS installments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  invoice_id CHAR(36) NOT NULL,
  installment_number INT NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  due_date DATE NOT NULL,
  paid_at TIMESTAMP NULL,
  payment_id CHAR(36) NULL,
  status ENUM('pending','paid','overdue') DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  INDEX idx_installments_invoice (invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- Expenses
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS expenses (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'NGN',
  category ENUM('office_supplies','transport','utilities','food','software','marketing','salaries','rent','equipment','other') DEFAULT 'other',
  expense_date DATE NOT NULL,
  description TEXT,
  receipt_url VARCHAR(500),
  is_billable TINYINT(1) DEFAULT 0,
  client_id CHAR(36) NULL,
  tax_deductible TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_expenses_user (user_id),
  INDEX idx_expenses_category (category),
  INDEX idx_expenses_date (expense_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
-- Products / Service Catalog
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  unit_price DECIMAL(15,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'NGN',
  unit ENUM('hour','day','week','month','item','service','kg','liter','other') DEFAULT 'item',
  tax_rate DECIMAL(5,2) DEFAULT 7.50,
  sku VARCHAR(100),
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_products_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
-- Notifications
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  type VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  data JSON,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user (user_id),
  INDEX idx_notifications_read (read_at),
  INDEX idx_notifications_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
-- Email Reminders
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS email_reminders (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  invoice_id CHAR(36) NOT NULL,
  type ENUM('before_due','on_due','after_due','custom') NOT NULL,
  days_offset INT DEFAULT 0,
  subject VARCHAR(255),
  body TEXT,
  sent_at TIMESTAMP NULL,
  status ENUM('pending','sent','failed') DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  INDEX idx_reminders_invoice (invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- Audit Log
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36),
  action VARCHAR(100) NOT NULL,
  model_type VARCHAR(100),
  model_id CHAR(36),
  old_values JSON,
  new_values JSON,
  ip_address VARCHAR(45),
  user_agent VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_user (user_id),
  INDEX idx_audit_model (model_type, model_id),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;
