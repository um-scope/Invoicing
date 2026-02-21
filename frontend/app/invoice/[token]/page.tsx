'use client';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { getPublicInvoice } from '@/lib/queries';
import { formatCurrency, formatDate } from '@/lib/utils';
import { FileText, Building2, Mail, Phone, MapPin, CreditCard, ExternalLink } from 'lucide-react';

export default function PublicInvoicePage() {
  const { token } = useParams<{ token: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ['public-invoice', token],
    queryFn: () => getPublicInvoice(token).then(r => r.data.data),
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500">Loading invoice...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">Invoice not found</p>
          <p className="text-sm text-gray-400">This invoice may have been deleted or the link is incorrect.</p>
        </div>
      </div>
    );
  }

  const invoice = data;
  const business = invoice.user?.businessProfile;
  const statusColors: Record<string, string> = {
    paid: 'bg-green-100 text-green-700', partially_paid: 'bg-yellow-100 text-yellow-700',
    overdue: 'bg-red-100 text-red-700', sent: 'bg-blue-100 text-blue-700',
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Invoice Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="px-8 py-10" style={{ background: `linear-gradient(135deg, ${business?.primary_color || '#1a56db'}, #0ea5e9)` }}>
            <div className="flex items-start justify-between">
              <div>
                {business?.logo && (
                  <img src={business.logo} alt="logo" className="h-12 w-auto object-contain mb-3 filter brightness-0 invert" />
                )}
                <h1 className="text-2xl font-bold text-white">{business?.business_name || 'Business'}</h1>
                {business?.address && <p className="text-blue-100 text-sm mt-1">{business.address}</p>}
                {(business?.phone || business?.email) && (
                  <p className="text-blue-100 text-sm">{business?.phone} · {business?.email}</p>
                )}
              </div>
              <div className="text-right">
                <p className="text-4xl font-black text-white">INVOICE</p>
                <p className="text-blue-200 text-lg">#{invoice.invoice_number}</p>
                <span className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-bold ${statusColors[invoice.status] || 'bg-gray-100 text-gray-700'}`}>
                  {invoice.status.replace(/_/g, ' ').toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          <div className="px-8 py-8">
            {/* Bill To & Dates */}
            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Bill To</h3>
                <p className="font-bold text-gray-900 text-lg">{invoice.client?.name}</p>
                {invoice.client?.company && <p className="text-gray-500">{invoice.client.company}</p>}
                {invoice.client?.email && (
                  <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                    <Mail className="w-3 h-3" />{invoice.client.email}
                  </div>
                )}
                {invoice.client?.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Phone className="w-3 h-3" />{invoice.client.phone}
                  </div>
                )}
              </div>
              <div className="text-right">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Details</h3>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500">Issue Date:</span><span className="font-medium">{formatDate(invoice.issue_date)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Due Date:</span><span className="font-medium text-red-600">{formatDate(invoice.due_date)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Currency:</span><span className="font-medium">{invoice.currency}</span></div>
                </div>
              </div>
            </div>

            {/* Line Items */}
            <table className="w-full mb-8">
              <thead>
                <tr className="bg-gray-50 rounded-lg">
                  <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-4 py-3 rounded-l-lg">Description</th>
                  <th className="text-center text-xs font-bold text-gray-500 uppercase tracking-wider px-4 py-3">Qty</th>
                  <th className="text-right text-xs font-bold text-gray-500 uppercase tracking-wider px-4 py-3">Unit Price</th>
                  <th className="text-right text-xs font-bold text-gray-500 uppercase tracking-wider px-4 py-3 rounded-r-lg">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items?.map((item, i) => (
                  <tr key={item.id || i} className="border-b border-gray-100">
                    <td className="px-4 py-4 text-sm text-gray-800">{item.description}</td>
                    <td className="px-4 py-4 text-sm text-gray-600 text-center">{item.quantity}</td>
                    <td className="px-4 py-4 text-sm text-gray-600 text-right">{formatCurrency(item.unit_price)}</td>
                    <td className="px-4 py-4 text-sm font-semibold text-gray-900 text-right">{formatCurrency(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="flex justify-end mb-8">
              <div className="w-80 space-y-2">
                <div className="flex justify-between text-sm"><span className="text-gray-500">Subtotal</span><span>{formatCurrency(invoice.subtotal)}</span></div>
                {parseFloat(String(invoice.discount_amount)) > 0 && (
                  <div className="flex justify-between text-sm"><span className="text-gray-500">Discount</span><span className="text-green-600">-{formatCurrency(invoice.discount_amount)}</span></div>
                )}
                {parseFloat(String(invoice.vat_amount)) > 0 && (
                  <div className="flex justify-between text-sm"><span className="text-gray-500">VAT ({invoice.vat_rate}%)</span><span>{formatCurrency(invoice.vat_amount)}</span></div>
                )}
                <div className="border-t-2 border-gray-200 pt-3 flex justify-between">
                  <span className="font-bold text-gray-900 text-lg">Total</span>
                  <span className="font-black text-2xl text-gray-900">{formatCurrency(invoice.total)}</span>
                </div>
                {parseFloat(String(invoice.amount_paid)) > 0 && (
                  <div className="flex justify-between text-sm"><span className="text-green-600">Paid</span><span className="text-green-600">-{formatCurrency(invoice.amount_paid)}</span></div>
                )}
                <div className="bg-blue-50 rounded-xl p-4 flex justify-between">
                  <span className="font-bold text-blue-700 text-lg">Balance Due</span>
                  <span className="font-black text-2xl text-blue-700">{formatCurrency(invoice.balance_due)}</span>
                </div>
              </div>
            </div>

            {/* Pay Button */}
            {invoice.status !== 'paid' && invoice.payment_link && (
              <div className="text-center py-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl mb-6">
                <p className="text-gray-700 font-semibold mb-3">Ready to pay? Click below to complete your payment securely.</p>
                <a
                  href={invoice.payment_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3 rounded-xl text-lg transition-all"
                >
                  <CreditCard className="w-5 h-5" />
                  Pay {formatCurrency(invoice.balance_due)} Now
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}

            {/* Bank Details */}
            {business?.bank_account_number && (
              <div className="bg-gray-50 rounded-xl p-5 mb-6">
                <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
                  <Building2 className="w-4 h-4" /> Bank Transfer Details
                </h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div><p className="text-gray-500 text-xs">Bank</p><p className="font-semibold text-gray-900">{business.bank_name}</p></div>
                  <div><p className="text-gray-500 text-xs">Account Number</p><p className="font-mono font-bold text-gray-900">{business.bank_account_number}</p></div>
                  <div><p className="text-gray-500 text-xs">Account Name</p><p className="font-semibold text-gray-900">{business.bank_account_name}</p></div>
                </div>
              </div>
            )}

            {/* Notes */}
            {invoice.notes && (
              <div className="border-t border-gray-100 pt-5 mb-4">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Notes</h4>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">{invoice.notes}</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 border-t border-gray-100 px-8 py-4 text-center">
            <p className="text-sm text-gray-500">{business?.invoice_footer || 'Thank you for your business!'}</p>
            <p className="text-xs text-gray-400 mt-1">Powered by SmartInvoice · Nigeria's #1 Invoicing Platform</p>
          </div>
        </div>
      </div>
    </div>
  );
}
