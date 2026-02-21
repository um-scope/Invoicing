const PDFDocument = require('pdfkit');
const logger = require('../utils/logger');
const path = require('path');
const fs = require('fs');

class PdfService {
  generateInvoicePDF(invoice, items, client, business) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 50, left: 60, right: 60 },
      });

      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const primaryColor = business?.primary_color || '#1a56db';
      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - 120;

      // ─── Header Background ───────────────────────────────────────
      doc.rect(0, 0, pageWidth, 150).fill(primaryColor);

      // Business name and logo area
      doc.fillColor('#ffffff').fontSize(22).font('Helvetica-Bold')
        .text(business?.business_name || 'Your Business', 60, 40, { width: 300 });

      if (business?.address) {
        doc.fontSize(9).font('Helvetica').fillColor('rgba(255,255,255,0.8)')
          .text(`${business.address}`, 60, 72, { width: 300 });
      }
      if (business?.phone || business?.email) {
        doc.text(`${business?.phone || ''} | ${business?.email || ''}`, 60, 86, { width: 300 });
      }

      // Invoice title on right
      doc.fontSize(32).font('Helvetica-Bold').fillColor('#ffffff')
        .text('INVOICE', 350, 40, { width: 210, align: 'right' });
      doc.fontSize(11).font('Helvetica').fillColor('rgba(255,255,255,0.85)')
        .text(`#${invoice.invoice_number}`, 350, 80, { width: 210, align: 'right' });

      // ─── Status Badge ─────────────────────────────────────────────
      const statusColors = {
        paid: '#16a34a', partially_paid: '#d97706', overdue: '#dc2626',
        sent: '#2563eb', draft: '#6b7280', cancelled: '#991b1b',
      };
      const statusColor = statusColors[invoice.status] || '#6b7280';
      doc.roundedRect(pageWidth - 160, 100, 100, 28, 14)
        .fill(statusColor);
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#ffffff')
        .text(invoice.status.replace('_', ' ').toUpperCase(), pageWidth - 160, 109, { width: 100, align: 'center' });

      // ─── Bill To / Dates Section ──────────────────────────────────
      doc.rect(0, 150, pageWidth, 1).fill('#e2e8f0');
      doc.fillColor('#1e293b').fontSize(10).font('Helvetica-Bold')
        .text('BILL TO', 60, 170);
      doc.fontSize(13).font('Helvetica-Bold').fillColor('#1e293b')
        .text(client?.name || 'Client Name', 60, 185, { width: 250 });
      if (client?.company) {
        doc.fontSize(10).font('Helvetica').fillColor('#64748b')
          .text(client.company, 60, 200, { width: 250 });
      }
      if (client?.email) {
        doc.fontSize(10).font('Helvetica').fillColor('#64748b')
          .text(client.email, 60, 214, { width: 250 });
      }
      if (client?.phone) {
        doc.text(client.phone, 60, 228, { width: 250 });
      }
      if (client?.address) {
        doc.text(client.address, 60, 242, { width: 250 });
      }

      // Dates section (right side)
      const dateX = 380;
      let dateY = 170;
      const dateRows = [
        ['Issue Date:', invoice.issue_date],
        ['Due Date:', invoice.due_date],
        ['Currency:', invoice.currency || 'NGN'],
      ];
      dateRows.forEach(([label, value]) => {
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#94a3b8').text(label, dateX, dateY, { width: 90 });
        doc.fontSize(9).font('Helvetica').fillColor('#1e293b').text(value?.toString() || '', dateX + 95, dateY, { width: 135, align: 'right' });
        dateY += 16;
      });

      // ─── Line Items Table ─────────────────────────────────────────
      const tableTop = 290;
      const colWidths = [contentWidth * 0.45, 80, 100, 100];
      const colX = [60, 60 + colWidths[0], 60 + colWidths[0] + colWidths[1], 60 + colWidths[0] + colWidths[1] + colWidths[2]];

      // Table header
      doc.rect(60, tableTop, contentWidth, 28).fill(primaryColor);
      const headers = ['Description', 'Qty', 'Unit Price', 'Amount'];
      headers.forEach((h, i) => {
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#ffffff')
          .text(h, colX[i] + 6, tableTop + 10, { width: colWidths[i] - 10, align: i > 0 ? 'right' : 'left' });
      });

      // Items
      let rowY = tableTop + 28;
      items.forEach((item, idx) => {
        if (idx % 2 === 0) {
          doc.rect(60, rowY, contentWidth, 26).fill('#f8fafc');
        }
        doc.fontSize(9).font('Helvetica').fillColor('#1e293b')
          .text(item.description || '', colX[0] + 6, rowY + 8, { width: colWidths[0] - 10 });
        doc.text(parseFloat(item.quantity).toFixed(2), colX[1] + 6, rowY + 8, { width: colWidths[1] - 10, align: 'right' });
        doc.text(`₦${parseFloat(item.unit_price).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`, colX[2] + 6, rowY + 8, { width: colWidths[2] - 10, align: 'right' });
        doc.text(`₦${parseFloat(item.total).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`, colX[3] + 6, rowY + 8, { width: colWidths[3] - 10, align: 'right' });
        rowY += 26;
      });

      // ─── Totals Section ────────────────────────────────────────────
      const totalsX = pageWidth - 280;
      let totalsY = rowY + 20;

      const totalsRows = [
        ['Subtotal', `₦${parseFloat(invoice.subtotal || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`],
        invoice.discount_amount > 0 ? [`Discount (${invoice.discount_type === 'percentage' ? invoice.discount_value + '%' : 'Fixed'})`, `-₦${parseFloat(invoice.discount_amount || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`] : null,
        invoice.vat_amount > 0 ? [`VAT (${invoice.vat_rate}%)`, `₦${parseFloat(invoice.vat_amount || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`] : null,
        invoice.late_fee_amount > 0 ? ['Late Fee', `₦${parseFloat(invoice.late_fee_amount || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`] : null,
      ].filter(Boolean);

      totalsRows.forEach(([label, value]) => {
        doc.fontSize(9).font('Helvetica').fillColor('#64748b').text(label, totalsX, totalsY, { width: 110 });
        doc.fontSize(9).fillColor('#1e293b').text(value, totalsX + 110, totalsY, { width: 110, align: 'right' });
        totalsY += 18;
      });

      // Grand Total
      totalsY += 4;
      doc.rect(totalsX - 10, totalsY - 5, 230, 34).fill(primaryColor);
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#ffffff')
        .text('TOTAL DUE', totalsX, totalsY + 8, { width: 110 });
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#ffffff')
        .text(`₦${parseFloat(invoice.balance_due || invoice.total || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`, totalsX + 110, totalsY + 6, { width: 110, align: 'right' });

      if (parseFloat(invoice.amount_paid) > 0) {
        totalsY += 40;
        doc.fontSize(9).font('Helvetica').fillColor('#16a34a')
          .text(`Amount Paid: ₦${parseFloat(invoice.amount_paid).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`, totalsX, totalsY, { width: 220, align: 'right' });
      }

      // ─── Notes & Terms ─────────────────────────────────────────────
      let bottomY = Math.max(totalsY + 60, rowY + 20);
      if (invoice.notes) {
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#64748b').text('NOTES', 60, bottomY);
        doc.fontSize(9).font('Helvetica').fillColor('#475569').text(invoice.notes, 60, bottomY + 14, { width: 350 });
        bottomY += 50;
      }

      if (business?.bank_account_number) {
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#64748b').text('BANK DETAILS', 60, bottomY);
        doc.fontSize(9).font('Helvetica').fillColor('#475569')
          .text(`Bank: ${business.bank_name || 'N/A'} | Account: ${business.bank_account_number} | Name: ${business.bank_account_name || 'N/A'}`, 60, bottomY + 14, { width: 400 });
        bottomY += 40;
      }

      // Footer
      const pageHeight = doc.page.height;
      doc.rect(0, pageHeight - 60, pageWidth, 60).fill('#f8fafc');
      doc.rect(0, pageHeight - 61, pageWidth, 1).fill('#e2e8f0');
      doc.fontSize(8).font('Helvetica').fillColor('#94a3b8')
        .text(business?.invoice_footer || 'Thank you for your business!', 60, pageHeight - 44, { width: contentWidth, align: 'center' });
      doc.text(`Generated by SmartInvoice | ${new Date().toLocaleDateString()}`, 60, pageHeight - 30, { width: contentWidth, align: 'center' });

      doc.end();
    });
  }
}

module.exports = new PdfService();
