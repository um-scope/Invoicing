# 💼 SmartInvoice — Nigeria's #1 Invoicing & Business Finance SaaS

[![Node.js](https://img.shields.io/badge/Node.js-20-green?logo=node.js)](https://nodejs.org)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org)
[![React Native](https://img.shields.io/badge/React_Native-0.73-blue?logo=react)](https://reactnative.dev)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-orange?logo=mysql)](https://mysql.com)
[![Docker](https://img.shields.io/badge/Docker-Compose-blue?logo=docker)](https://docker.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

> **Production-ready** full-stack invoicing and financial management SaaS built specifically for Nigerian freelancers and small businesses. Generate professional invoices, receive payments via Paystack/Flutterwave/Monnify, track expenses, and manage your entire business finance from web and mobile.

---

## 📸 Features Overview

### 🧾 Invoicing
- Professional invoice creation with NGN/USD/GBP/EUR support
- Auto-numbering (INV-0001, INV-0002…)
- Multiple templates (Classic, Modern, Minimal, Professional)
- QR code payment links on every invoice
- PDF generation & download
- Public client view links
- Recurring/scheduled invoices
- Installment payment plans
- Multi-currency with real-time FX

### 💳 Payments
- **Paystack** integration (Cards, Bank Transfer, USSD)
- **Flutterwave** integration
- **Monnify** integration
- Manual payment recording (Cash, Bank Transfer, Cheque)
- Partial payments & installments
- Payment reminders (automated)
- Payment receipt emails

### 👥 Client Management
- Client directory with portal access
- Client-specific payment terms & currency
- Invoice history per client
- Client revenue analytics
- Client self-service portal

### 💸 Expense Tracking
- Record business expenses by category
- Receipt upload
- Billable expense tagging
- Tax deductible marking
- Monthly expense reports

### 📊 Reports & Analytics
- Revenue trends (monthly/yearly charts)
- Invoice status breakdown
- Top clients by revenue
- Expense vs Revenue (P&L)
- Tax summary for FIRS filing

### 📱 Mobile App (React Native)
- Full iOS & Android support
- Offline-ready dashboard
- Create & send invoices on-the-go
- Push notifications for payments
- Biometric authentication

### 👨‍👩‍👧 Team & Access Control
- Invite team members (Admin/Staff/Viewer)
- Role-based permissions
- Audit trail for all actions

### 🔔 Automation
- Automated payment reminders (before/on/after due)
- Overdue invoice flagging (daily cron)
- Recurring invoice generation
- Email notifications

### 🔒 Security
- JWT + Refresh Token authentication
- Rate limiting per endpoint
- Helmet security headers
- Input validation & sanitization
- SQL injection protection (Sequelize ORM)
- Google OAuth 2.0 support

---

## 🏗️ Architecture

```
smartinvoice/
├── backend/                 # Node.js + Express REST API
│   ├── src/
│   │   ├── config/          # Database, email, passport config
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/       # Auth, validation, error handling
│   │   ├── models/          # Sequelize ORM models
│   │   ├── routes/          # Express routers
│   │   ├── services/        # Business logic (PDF, email, payments)
│   │   ├── jobs/            # Cron jobs (reminders, recurring)
│   │   └── utils/           # Helpers, logger
│   └── Dockerfile
│
├── frontend/                # Next.js 14 Web App
│   ├── app/                 # App Router pages
│   │   ├── (auth)/          # Login, Register, Forgot Password
│   │   ├── dashboard/       # Main dashboard
│   │   ├── invoices/        # Invoice list + detail + create
│   │   ├── clients/         # Client management
│   │   ├── expenses/        # Expense tracking
│   │   ├── reports/         # Analytics & reports
│   │   ├── payments/        # Payment history
│   │   └── settings/        # Profile, business, subscription
│   ├── components/          # Reusable UI components
│   └── Dockerfile
│
├── mobile/                  # React Native App
│   ├── src/
│   │   ├── screens/         # All app screens
│   │   ├── navigation/      # React Navigation
│   │   ├── services/        # API client
│   │   ├── store/           # State management (Zustand)
│   │   └── utils/           # Theme, formatters
│   └── App.tsx
│
├── database/
│   ├── init/                # SQL schema files
│   ├── migrations/          # Sequelize migrations
│   └── seeds/               # Development seed data
│
├── nginx/                   # Reverse proxy configuration
│   ├── nginx.conf
│   └── conf.d/
│
├── docker-compose.yml       # Production Docker stack
└── .env.example             # Environment template
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js v20+
- MySQL 8.0+ (or Docker)
- npm 10+

### Option A: Docker (Recommended for Production)

```bash
# 1. Clone the repository
git clone https://github.com/your-org/smartinvoice.git
cd smartinvoice

# 2. Configure environment
cp .env.example .env
# Edit .env with your values (DB passwords, JWT secrets, payment keys)

# 3. Start all services
docker-compose up -d

# 4. Run database migrations
docker-compose exec api npm run db:migrate
docker-compose exec api npm run db:seed  # Optional: seed demo data

# 5. Access the application
# Web App:   https://app.smartinvoice.ng (or http://localhost:3000)
# API:       https://api.smartinvoice.ng (or http://localhost:5000)
# DB Admin:  http://localhost:8080 (dev profile only)
```

### Option B: Local Development

```bash
# ─── Backend ───────────────────────────────────────
cd backend
cp ../.env.example .env.local
# Edit .env.local

npm install
npm run db:migrate    # Run Sequelize migrations
npm run db:seed       # Optional: seed demo data
npm run dev           # Start with nodemon (hot reload)
# API running at http://localhost:5000

# ─── Frontend ──────────────────────────────────────
cd ../frontend
cp ../.env.example .env.local
# Set NEXT_PUBLIC_API_URL=http://localhost:5000

npm install
npm run dev           # Start Next.js dev server
# Web App at http://localhost:3000

# ─── Mobile ────────────────────────────────────────
cd ../mobile
npm install
# For Android: npx react-native run-android
# For iOS:     npx react-native run-ios
```

---

## 🔧 Environment Configuration

Copy `.env.example` to `.env` and configure:

| Variable | Description | Example |
|---|---|---|
| `JWT_SECRET` | JWT signing key (32+ chars) | `super_secret_key_here` |
| `JWT_REFRESH_SECRET` | Refresh token key (32+ chars) | `another_secret_key` |
| `MYSQL_PASSWORD` | Database password | `strong_password` |
| `PAYSTACK_SECRET_KEY` | Paystack secret key | `sk_live_xxx` |
| `FLUTTERWAVE_SECRET_KEY` | Flutterwave secret | `FLWSECK_LIVE-xxx` |
| `MAIL_HOST` | SMTP server | `smtp.mailgun.org` |
| `MAIL_USER` | SMTP username | `postmaster@mg.xxx.ng` |
| `MAIL_PASS` | SMTP password | `mailgun_key` |

---

## 📡 API Reference

Base URL: `https://api.smartinvoice.ng/api`

### Authentication
```
POST   /auth/register          Register new account
POST   /auth/login             Login with email/password
POST   /auth/refresh           Refresh access token
POST   /auth/logout            Invalidate tokens
GET    /auth/me                Get current user
POST   /auth/forgot-password   Send password reset email
POST   /auth/reset-password    Reset password with token
GET    /auth/google            Google OAuth redirect
GET    /auth/google/callback   Google OAuth callback
```

### Invoices
```
GET    /invoices               List invoices (paginated, filterable)
POST   /invoices               Create invoice
GET    /invoices/:id           Get invoice detail
PUT    /invoices/:id           Update invoice
DELETE /invoices/:id           Delete invoice
POST   /invoices/:id/send      Send invoice email to client
POST   /invoices/:id/pay       Record payment
POST   /invoices/:id/payment-link   Generate payment gateway link
GET    /invoices/:id/pdf       Download invoice PDF
GET    /invoices/public/:token  Public view (no auth required)
```

### Clients
```
GET    /clients                List clients
POST   /clients                Create client
GET    /clients/:id            Get client
PUT    /clients/:id            Update client
DELETE /clients/:id            Delete client
GET    /clients/:id/invoices   Client invoice history
```

### Payments
```
GET    /payments               List payments
GET    /payments/verify        Verify gateway payment
POST   /payments/paystack/callback   Paystack webhook
POST   /payments/flutterwave/callback   FLW webhook
```

### Expenses
```
GET    /expenses               List expenses
POST   /expenses               Create expense
PUT    /expenses/:id           Update expense
DELETE /expenses/:id           Delete expense
```

### Dashboard & Reports
```
GET    /dashboard              Overview stats + recent activity
GET    /dashboard/reports/revenue   Revenue chart data (by year)
```

### Business Profile
```
GET    /business/profile       Get business profile
PUT    /business/profile       Update profile
POST   /business/logo          Upload logo
```

### Subscription
```
GET    /subscription/plans     Get all plans & pricing
POST   /subscription/upgrade   Start subscription
GET    /subscription/current   Current subscription status
POST   /subscription/cancel    Cancel subscription
```

---

## 💰 Subscription Plans

| Plan | Price (NGN/mo) | Invoices | Clients | Features |
|---|---|---|---|---|
| **Free** | ₦0 | 5/mo | 3 | Basic invoicing |
| **Starter** | ₦5,000 | 50/mo | 25 | + Recurring, Reminders |
| **Professional** | ₦15,000 | Unlimited | Unlimited | + Team (3), Reports, API |
| **Enterprise** | ₦50,000 | Unlimited | Unlimited | + Team (10), White-label, Priority Support |

---

## 🏦 Payment Gateway Setup

### Paystack
1. Create account at [paystack.com](https://paystack.com)
2. Get Live Secret Key from Settings → API Keys & Webhooks
3. Set webhook URL: `https://api.smartinvoice.ng/api/payments/paystack/callback`

### Flutterwave
1. Create account at [flutterwave.com](https://flutterwave.com)
2. Get API keys from Developer Hub
3. Set webhook URL: `https://api.smartinvoice.ng/api/payments/flutterwave/callback`

### Monnify
1. Create account at [monnify.com](https://monnify.com)
2. Get API key and Secret Key
3. Set webhook URL: `https://api.smartinvoice.ng/api/payments/monnify/callback`

---

## 📱 Mobile App Build

### Android
```bash
cd mobile
npm install
cd android && ./gradlew assembleRelease
# APK at: android/app/build/outputs/apk/release/app-release.apk

# For Play Store:
./gradlew bundleRelease
```

### iOS
```bash
cd mobile
pod install --project-directory=ios
npx react-native run-ios --configuration Release
# Use Xcode to archive for App Store
```

---

## 🚢 Production Deployment

### Server Requirements
- Ubuntu 22.04 LTS
- 2 vCPU, 4GB RAM (minimum)
- 50GB SSD
- Docker + Docker Compose
- Domain with DNS configured

### SSL Certificate (Let's Encrypt)
```bash
sudo apt install certbot
sudo certbot certonly --standalone -d api.smartinvoice.ng -d app.smartinvoice.ng
sudo cp /etc/letsencrypt/live/api.smartinvoice.ng/fullchain.pem nginx/ssl/
sudo cp /etc/letsencrypt/live/api.smartinvoice.ng/privkey.pem nginx/ssl/
```

### Deploy
```bash
git pull origin main
docker-compose pull
docker-compose up -d --build
docker-compose exec api npm run db:migrate
```

### Monitoring & Logs
```bash
docker-compose logs -f api         # API logs
docker-compose logs -f web         # Frontend logs
docker-compose logs -f nginx       # Nginx access logs
docker-compose ps                  # Check service health
```

---

## 🧪 Running Tests

```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test

# E2E tests (coming soon)
npm run test:e2e
```

---

## 📁 Project Structure Details

### Backend Models
- `User` — Authentication & user accounts
- `BusinessProfile` — Company details, branding, banking
- `Subscription` — Plan & billing management
- `Client` — Customer directory
- `Invoice` — Invoice lifecycle & status
- `InvoiceItem` — Line items on invoices
- `Payment` — Payment records & gateway responses
- `Installment` — Payment plan scheduling
- `Expense` — Business expense tracking
- `Product` — Service/product catalog
- `Notification` — In-app notification center
- `TeamMember` — Multi-user team access
- `EmailReminder` — Automated reminder scheduling
- `AuditLog` — Complete action audit trail

### Key Technologies
| Layer | Technology | Reason |
|---|---|---|
| API | Node.js + Express | Fast, scalable, ecosystem |
| ORM | Sequelize | MySQL + migrations |
| Auth | JWT + Passport.js | Stateless, secure |
| PDF | PDFKit | Server-side, no browser needed |
| Email | Nodemailer | SMTP + HTML templates |
| Jobs | node-cron | Reminders, recurring invoices |
| Frontend | Next.js 14 | SSR, App Router, SEO |
| State | Zustand | Lightweight, simple |
| Mobile | React Native 0.73 | Cross-platform iOS/Android |
| Proxy | Nginx | SSL, caching, rate limiting |
| DB | MySQL 8.0 | Reliable, Nigerian hosting support |
| Cache | Redis | Sessions, rate limiting |

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m 'feat: add my feature'`
4. Push to branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📝 License

MIT License — see [LICENSE](LICENSE) file for details.

---

## 💬 Support

- **Email**: support@smartinvoice.ng
- **Twitter**: [@SmartInvoiceNG](https://twitter.com/SmartInvoiceNG)
- **Website**: [smartinvoice.ng](https://smartinvoice.ng)

---

*Built with ❤️ for Nigerian entrepreneurs and small businesses*

---

## 🔄 Changelog

### v1.0.0 — 2026-02-21 (Initial Release)
- Complete production-ready full-stack SmartInvoice SaaS
- Backend: Node.js + Express REST API with 14 models
- Frontend: Next.js 14 web app with 10+ pages
- Mobile: React Native app with 10 screens
- Database: MySQL 8.0 schema with 15 tables
- Docker: Full Compose stack with Nginx, Redis
- Payment: Paystack, Flutterwave, Monnify integrations
