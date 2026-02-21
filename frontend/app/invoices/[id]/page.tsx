'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ChevronLeft, Send, Download, Copy, Link2, Check, Eye, Clock,
  CreditCard, AlertCircle, MoreVertical, FileText, Building2, Phone, Mail
} from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  getInvoice, sendInvoice, downloadInvoicePdf, generatePaymentLink,
  markInvoicePaid, getLateFeeRules, applyLateFee, sendManualReminder
} from '@/lib/queries';
import { formatCurrency, formatDate, copyToClipboard } from '@/lib/utils';

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [markingPaid, setMarkingPaid] = useState(false);
  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => getInvoice(id).then(r => r.data.data),
    enabled: !!id,
  });

  const sendMutation = useMutation({
    mutationFn: () => sendInvoice(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoice', id] }); toast.success('Invoice sent!'); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to send'),
  });

  const payLinkMutation = useMutation({
    mutationFn: (provider: string) => generatePaymentLink(id, provider),
    onSuccess: (res) => {
      const link = res.data.data.payment_link;
      copyToClipboard(link);
      toast.success('Payment link copied to clipboard!');
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to generate link'),
  });

  const markPaidMutation = useMutation({
    mutationFn: (amount: number) => markInvoicePaid(id, { amount }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoice', id] });
      setShowPayForm(false);
      toast.success('Payment recorded!');
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to record payment'),
  });

  const reminderMutation = useMutation({
    mutationFn: () => sendManualReminder(id, ['email', 'whatsapp']),
    onSuccess: () => toast.success('Reminder sent!'),
    onError: () => toast.error('Failed to send reminder'),
  });

  const handleDownload = async () => {
    try {
      const res = await downloadInvoicePdf(id);
      const url = URL.createObjectURL(new Blob([res.data as BlobPart]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${data?.invoice_number}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Failed to download'); }
  };

  const invoice = data;

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="max-w-5xl mx-auto space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  if (!invoice) return (
    <DashboardLayout>
      <div className="text-center py-20">
        <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500">Invoice not found</p>
        <Link href="/invoices" className="text-blue-600 text-sm hover:underline">Back to invoices</Link>
      </div>
    </DashboardLayout>
  );

  const isPaid = invoice.status === 'paid';
  const canSend = ['draft', 'sent', 'viewed'].includes(invoice.status);
  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invoice/${invoice.public_token}`;

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Link href="/invoices">
              <button className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <ChevronLeft className="w-5 h-5" />
              </button>
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">#{invoice.invoice_number}</h2>
                <StatusBadge status={invoice.status} />
                {invoice.late_fee_applied && (
                  <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">Late Fee Applied</span>
                )}
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                Issued {formatDate(invoice.issue_date)} · Due {formatDate(invoice.due_date)}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" icon={<Download className="w-4 h-4" />} onClick={handleDownload}>
              PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<Link2 className="w-4 h-4" />}
              onClick={() => { copyToClipboard(publicUrl); toast.success('Link copied!'); }}
            >
              Copy Link
            </Button>
            {canSend && (
              <Button
                size="sm"
                icon={<Send className="w-4 h-4" />}
                loading={sendMutation.isPending}
                onClick={() => sendMutation.mutate()}
              >
                {invoice.status === 'draft' ? 'Send Invoice' : 'Resend'}
              </Button>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Invoice View */}
          <div className="lg:col-span-2 space-y-6">
            {/* Business & Client */}
            <Card>
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">From</h4>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                      <Building2 className="w-4 h-4 text-blue-600" />
                    </div>
                    <p className="font-bold text-gray-900 dark:text-white">
                      {invoice.user?.businessProfile?.business_name || 'Your Business'}
                    </p>
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Bill To</h4>
                  <p className="font-bold text-gray-900 dark:text-white">{invoice.client?.name}</p>
                  {invoice.client?.company && <p className="text-sm text-gray-500 dark:text-gray-400">{invoice.client.company}</p>}
                  {invoice.client?.email && (
                    <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 mt-1">
                      <Mail className="w-3 h-3" />{invoice.client.email}
                    </div>
                  )}
                  {invoice.client?.phone && (
                    <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                      <Phone className="w-3 h-3" />{invoice.client.phone}
                    </div>
                  )}
                </div>
              </div>
            </Card>

            {/* Line Items */}
            <Card padding="none">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-800/50">
                    <tr>
                      <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-3">Description</th>
                      <th className="text-center text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Qty</th>
                      <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Unit Price</th>
                      <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-6 py-3">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {invoice.items?.map((item, i) => (
                      <tr key={item.id || i} className="hover:bg-gray-50 dark:hover:bg-gray-800/20">
                        <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">{item.description}</td>
                        <td className="px-4 py-4 text-sm text-gray-700 dark:text-gray-300 text-center">{item.quantity}</td>
                        <td className="px-4 py-4 text-sm text-gray-700 dark:text-gray-300 text-right">{formatCurrency(item.unit_price)}</td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-900 dark:text-white text-right">{formatCurrency(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="border-t border-gray-100 dark:border-gray-800 px-6 py-4">
                <div className="ml-auto max-w-xs space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Subtotal</span>
                    <span className="text-gray-900 dark:text-white">{formatCurrency(invoice.subtotal)}</span>
                  </div>
                  {parseFloat(String(invoice.discount_amount)) > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">Discount</span>
                      <span className="text-green-600">-{formatCurrency(invoice.discount_amount)}</span>
                    </div>
                  )}
                  {parseFloat(String(invoice.vat_amount)) > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">VAT ({invoice.vat_rate}%)</span>
                      <span className="text-gray-900 dark:text-white">{formatCurrency(invoice.vat_amount)}</span>
                    </div>
                  )}
                  {parseFloat(String(invoice.late_fee_amount)) > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-orange-600">Late Fee</span>
                      <span className="text-orange-600">{formatCurrency(invoice.late_fee_amount)}</span>
                    </div>
                  )}
                  <div className="border-t border-gray-200 dark:border-gray-700 pt-2 flex justify-between">
                    <span className="font-bold text-gray-900 dark:text-white">Total</span>
                    <span className="text-lg font-black text-gray-900 dark:text-white">{formatCurrency(invoice.total)}</span>
                  </div>
                  {parseFloat(String(invoice.amount_paid)) > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-green-600">Amount Paid</span>
                      <span className="text-green-600">-{formatCurrency(invoice.amount_paid)}</span>
                    </div>
                  )}
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 flex justify-between">
                    <span className="font-bold text-blue-700 dark:text-blue-300">Balance Due</span>
                    <span className="text-xl font-black text-blue-700 dark:text-blue-300">{formatCurrency(invoice.balance_due)}</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Notes */}
            {invoice.notes && (
              <Card>
                <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Notes</h4>
                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{invoice.notes}</p>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Payment Status */}
            <Card>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-4">Payment</h4>

              <div className="space-y-3 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Total</span>
                  <span className="font-semibold">{formatCurrency(invoice.total)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Paid</span>
                  <span className="font-semibold text-green-600">{formatCurrency(invoice.amount_paid)}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-gray-100 dark:border-gray-800 pt-2">
                  <span className="font-bold text-gray-900 dark:text-white">Balance</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">{formatCurrency(invoice.balance_due)}</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-4">
                <div
                  className="bg-green-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(100, (parseFloat(String(invoice.amount_paid)) / parseFloat(String(invoice.total))) * 100)}%` }}
                />
              </div>

              {!isPaid && (
                <div className="space-y-2">
                  <Button
                    className="w-full"
                    icon={<CreditCard className="w-4 h-4" />}
                    loading={payLinkMutation.isPending}
                    onClick={() => payLinkMutation.mutate('paystack')}
                  >
                    Generate Payment Link
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    icon={<Check className="w-4 h-4" />}
                    onClick={() => setShowPayForm(!showPayForm)}
                  >
                    Mark as Paid
                  </Button>

                  {showPayForm && (
                    <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg space-y-3">
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Record Manual Payment</p>
                      <input
                        type="number"
                        value={payAmount}
                        onChange={e => setPayAmount(e.target.value)}
                        placeholder={`Amount (max ${formatCurrency(invoice.balance_due)})`}
                        className="w-full text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                      />
                      <Button
                        className="w-full"
                        size="sm"
                        loading={markPaidMutation.isPending}
                        onClick={() => markPaidMutation.mutate(parseFloat(payAmount) || parseFloat(String(invoice.balance_due)))}
                      >
                        Record Payment
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </Card>

            {/* Activity */}
            <Card>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-4">Activity</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <FileText className="w-3 h-3 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-gray-700 dark:text-gray-300">Created</p>
                    <p className="text-xs text-gray-400">{formatDate(invoice.created_at)}</p>
                  </div>
                </div>
                {invoice.sent_at && (
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <Send className="w-3 h-3 text-green-600" />
                    </div>
                    <div>
                      <p className="text-gray-700 dark:text-gray-300">Sent to client</p>
                      <p className="text-xs text-gray-400">{formatDate(invoice.sent_at)}</p>
                    </div>
                  </div>
                )}
                {invoice.viewed_at && (
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-6 h-6 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <Eye className="w-3 h-3 text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-gray-700 dark:text-gray-300">Viewed by client</p>
                      <p className="text-xs text-gray-400">{formatDate(invoice.viewed_at)}</p>
                    </div>
                  </div>
                )}
                {invoice.paid_at && (
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-3 h-3 text-green-600" />
                    </div>
                    <div>
                      <p className="text-gray-700 dark:text-gray-300">Paid in full</p>
                      <p className="text-xs text-gray-400">{formatDate(invoice.paid_at)}</p>
                    </div>
                  </div>
                )}
              </div>

              {!isPaid && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-4"
                  loading={reminderMutation.isPending}
                  onClick={() => reminderMutation.mutate()}
                >
                  Send Reminder
                </Button>
              )}
            </Card>

            {/* Quick Links */}
            <Card>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Quick Actions</h4>
              <div className="space-y-2">
                <a href={`/invoices/${id}/edit`} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Edit Invoice
                </a>
                <Link href={`/clients/${invoice.client_id}`} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  View Client Profile
                </Link>
                <a
                  href={`${process.env.NEXT_PUBLIC_APP_URL}/invoice/${invoice.public_token}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  Public Invoice Page ↗
                </a>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
