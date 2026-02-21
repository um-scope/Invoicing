const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.MAIL_PORT) || 587,
      secure: process.env.MAIL_SECURE === 'true',
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD,
      },
    });
  }

  async send({ to, subject, html, attachments = [] }) {
    try {
      const result = await this.transporter.sendMail({
        from: `"${process.env.MAIL_FROM_NAME || 'SmartInvoice'}" <${process.env.MAIL_FROM_EMAIL}>`,
        to,
        subject,
        html,
        attachments,
      });
      logger.info(`Email sent to ${to}: ${subject}`);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      logger.error(`Email failed to ${to}: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  getBaseTemplate(title, content, footer = '') {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f4f7fb; color: #1a202c; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #1a56db 0%, #0ea5e9 100%); padding: 32px; text-align: center; }
    .header h1 { color: #fff; margin: 0; font-size: 24px; font-weight: 700; }
    .header p { color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px; }
    .body { padding: 32px; }
    .footer { background: #f8fafc; padding: 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
    .btn { display: inline-block; background: #1a56db; color: #fff; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 16px 0; }
    .invoice-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0; }
    .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0; }
    .amount { font-size: 28px; font-weight: 700; color: #1a56db; }
    .badge { display: inline-block; background: #fef3c7; color: #d97706; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .badge.overdue { background: #fee2e2; color: #dc2626; }
    .badge.paid { background: #dcfce7; color: #16a34a; }
    h2 { color: #1e293b; margin-top: 0; }
    p { line-height: 1.6; color: #475569; }
  </style>
</head>
<body>
  <div style="padding: 20px; background: #f4f7fb;">
    <div class="container">
      <div class="header">
        <h1>💼 SmartInvoice</h1>
        <p>Nigeria's #1 Business Invoicing Platform</p>
      </div>
      <div class="body">
        ${content}
      </div>
      <div class="footer">
        ${footer || `
          <p>SmartInvoice | Helping Nigerian businesses get paid faster</p>
          <p>© ${new Date().getFullYear()} SmartInvoice. All rights reserved.</p>
          <p style="margin-top: 12px; font-size: 11px; color: #94a3b8;">
            You're receiving this email because you have an account with SmartInvoice.
          </p>
        `}
      </div>
    </div>
  </div>
</body>
</html>`;
  }

  async sendWelcome({ email, firstName, verificationUrl }) {
    const content = `
      <h2>Welcome to SmartInvoice, ${firstName}! 🎉</h2>
      <p>You're now part of Nigeria's fastest-growing invoicing platform. Get paid faster, track your expenses, and grow your business.</p>
      <p>To get started, please verify your email address:</p>
      <div style="text-align: center;">
        <a href="${verificationUrl}" class="btn">Verify My Email</a>
      </div>
      <p>Or copy this link: <a href="${verificationUrl}">${verificationUrl}</a></p>
      <p>This link expires in 24 hours.</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;"/>
      <p><strong>What you can do with SmartInvoice:</strong></p>
      <ul>
        <li>✅ Create professional invoices in minutes</li>
        <li>✅ Accept payments via Paystack & Flutterwave</li>
        <li>✅ Auto-send payment reminders</li>
        <li>✅ Track expenses & calculate profit</li>
      </ul>
    `;
    return this.send({ to: email, subject: 'Welcome to SmartInvoice – Verify Your Email', html: this.getBaseTemplate('Welcome', content) });
  }

  async sendPasswordReset({ email, firstName, resetUrl }) {
    const content = `
      <h2>Reset Your Password</h2>
      <p>Hi ${firstName}, we received a request to reset your password.</p>
      <div style="text-align: center;">
        <a href="${resetUrl}" class="btn">Reset Password</a>
      </div>
      <p>This link expires in 1 hour. If you didn't request this, ignore this email.</p>
    `;
    return this.send({ to: email, subject: 'SmartInvoice – Password Reset Request', html: this.getBaseTemplate('Password Reset', content) });
  }

  async sendInvoice({ to, clientName, invoice, businessProfile, pdfBuffer }) {
    const content = `
      <h2>Invoice from ${businessProfile.business_name}</h2>
      <p>Dear ${clientName},</p>
      <p>Please find attached your invoice. You can also view and pay online using the button below.</p>
      <div class="invoice-box">
        <div class="row"><span>Invoice #</span><strong>${invoice.invoice_number}</strong></div>
        <div class="row"><span>Issue Date</span><span>${invoice.issue_date}</span></div>
        <div class="row"><span>Due Date</span><span>${invoice.due_date}</span></div>
        <div class="row"><span>Amount Due</span><strong>₦${parseFloat(invoice.balance_due).toLocaleString()}</strong></div>
      </div>
      <div style="text-align: center;">
        <a href="${process.env.FRONTEND_URL}/invoice/${invoice.public_token}" class="btn">View & Pay Invoice</a>
      </div>
      <p>If you have any questions, please contact ${businessProfile.email || 'the sender'}.</p>
    `;
    return this.send({
      to,
      subject: `Invoice #${invoice.invoice_number} from ${businessProfile.business_name} – ₦${parseFloat(invoice.total).toLocaleString()}`,
      html: this.getBaseTemplate('Invoice', content),
      attachments: pdfBuffer ? [{
        filename: `invoice-${invoice.invoice_number}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      }] : [],
    });
  }

  async sendPaymentReminder({ to, clientName, invoice, businessName, type }) {
    const typeMessages = {
      before_due: `This is a friendly reminder that Invoice #${invoice.invoice_number} is due in 24 hours.`,
      on_due: `Invoice #${invoice.invoice_number} is due today.`,
      after_due: `Invoice #${invoice.invoice_number} is now 3 days overdue.`,
      weekly_followup: `Invoice #${invoice.invoice_number} is still outstanding. Please arrange payment at your earliest convenience.`,
    };

    const content = `
      <h2>Payment Reminder</h2>
      <p>Dear ${clientName},</p>
      <p>${typeMessages[type] || typeMessages.after_due}</p>
      <div class="invoice-box">
        <div class="row"><span>Invoice #</span><strong>${invoice.invoice_number}</strong></div>
        <div class="row"><span>Due Date</span><span class="${type === 'after_due' ? 'badge overdue' : 'badge'}">${invoice.due_date}</span></div>
        <div class="row"><span>Amount Due</span><strong style="color:#dc2626;">₦${parseFloat(invoice.balance_due).toLocaleString()}</strong></div>
      </div>
      <div style="text-align: center;">
        <a href="${process.env.FRONTEND_URL}/invoice/${invoice.public_token}" class="btn">Pay Now</a>
      </div>
      <p>If you've already made this payment, please disregard this reminder.</p>
    `;
    return this.send({
      to,
      subject: `Payment Reminder: Invoice #${invoice.invoice_number} from ${businessName}`,
      html: this.getBaseTemplate('Payment Reminder', content),
    });
  }

  async sendPaymentReceipt({ to, clientName, payment, invoice, businessProfile }) {
    const content = `
      <h2>Payment Received – Thank You! ✅</h2>
      <p>Dear ${clientName},</p>
      <p>We have received your payment. Here are the details:</p>
      <div class="invoice-box">
        <div class="row"><span>Invoice #</span><strong>${invoice.invoice_number}</strong></div>
        <div class="row"><span>Amount Paid</span><strong style="color:#16a34a;">₦${parseFloat(payment.amount).toLocaleString()}</strong></div>
        <div class="row"><span>Reference</span><span>${payment.provider_reference || 'N/A'}</span></div>
        <div class="row"><span>Date</span><span>${new Date(payment.payment_date).toLocaleDateString()}</span></div>
        <div class="row"><span>Balance Due</span><span>${parseFloat(invoice.balance_due) === 0 ? '<span class="badge paid">PAID IN FULL</span>' : '₦' + parseFloat(invoice.balance_due).toLocaleString()}</span></div>
      </div>
      <p>Thank you for your business, ${clientName}!</p>
    `;
    return this.send({
      to,
      subject: `Payment Receipt – Invoice #${invoice.invoice_number} | ${businessProfile.business_name}`,
      html: this.getBaseTemplate('Payment Receipt', content),
    });
  }

  async sendLateFeeNotification({ to, clientName, invoice, lateFeeAmount, businessName }) {
    const content = `
      <h2>Late Payment Fee Applied</h2>
      <p>Dear ${clientName},</p>
      <p>A late payment fee has been applied to Invoice #${invoice.invoice_number} as it is overdue.</p>
      <div class="invoice-box">
        <div class="row"><span>Invoice #</span><strong>${invoice.invoice_number}</strong></div>
        <div class="row"><span>Late Fee Added</span><strong style="color:#dc2626;">₦${parseFloat(lateFeeAmount).toLocaleString()}</strong></div>
        <div class="row"><span>New Total Due</span><strong>₦${parseFloat(invoice.balance_due).toLocaleString()}</strong></div>
      </div>
      <div style="text-align: center;">
        <a href="${process.env.FRONTEND_URL}/invoice/${invoice.public_token}" class="btn">Pay Now to Avoid More Fees</a>
      </div>
    `;
    return this.send({
      to,
      subject: `Late Fee Applied – Invoice #${invoice.invoice_number} | ${businessName}`,
      html: this.getBaseTemplate('Late Fee Notice', content),
    });
  }

  async sendTeamInvite({ to, ownerName, businessName, role, inviteUrl }) {
    const content = `
      <h2>You're Invited to Join ${businessName}</h2>
      <p>${ownerName} has invited you to join their business account on SmartInvoice as a <strong>${role}</strong>.</p>
      <div style="text-align: center;">
        <a href="${inviteUrl}" class="btn">Accept Invitation</a>
      </div>
      <p>This invitation expires in 48 hours.</p>
    `;
    return this.send({
      to,
      subject: `You're invited to join ${businessName} on SmartInvoice`,
      html: this.getBaseTemplate('Team Invitation', content),
    });
  }
}

module.exports = new EmailService();
