'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus, Search, Filter, FileText, MoreHorizontal, Send,
  Download, Copy, Trash2, Eye, Check, Link2, AlertCircle
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { getInvoices, deleteInvoice, sendInvoice, downloadInvoicePdf, duplicateInvoice } from '@/lib/queries';
import { formatCurrency, formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { Invoice } from '@/types';

const STATUS_FILTERS = [
  { value: '', label: 'All Status' },
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'viewed', label: 'Viewed' },
  { value: 'partially_paid', label: 'Partial' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
];

export default function InvoicesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const qc = useQueryClient();
  const router = useRouter();

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', { search, status, page }],
    queryFn: () => getInvoices({ search, status, page, limit: 15 }).then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteInvoice,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); toast.success('Invoice deleted'); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Delete failed'),
  });

  const sendMutation = useMutation({
    mutationFn: sendInvoice,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); toast.success('Invoice sent to client!'); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Send failed'),
  });

  const duplicateMutation = useMutation({
    mutationFn: duplicateInvoice,
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('Invoice duplicated');
      router.push(`/invoices/${res.data.data.id}`);
    },
  });

  const handleDownload = async (inv: Invoice) => {
    try {
      const res = await downloadInvoicePdf(inv.id);
      const url = URL.createObjectURL(new Blob([res.data as BlobPart]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${inv.invoice_number}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download PDF');
    }
  };

  const invoices: Invoice[] = data?.data || [];
  const meta = data?.meta;

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Invoices</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {meta?.total || 0} total invoices
            </p>
          </div>
          <Link href="/invoices/new">
            <Button icon={<Plus className="w-4 h-4" />}>New Invoice</Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by invoice number..."
              className="w-full pl-9 pr-4 py-2.5 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {STATUS_FILTERS.map(f => (
              <button
                key={f.value}
                onClick={() => { setStatus(f.value); setPage(1); }}
                className={`whitespace-nowrap px-3 py-2 text-sm rounded-lg font-medium transition-all ${
                  status === f.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          {isLoading ? (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-4 flex items-center gap-4">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <div key={j} className="h-4 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" style={{ width: `${[100, 150, 80, 100, 70][j]}px` }} />
                  ))}
                </div>
              ))}
            </div>
          ) : invoices.length === 0 ? (
            <div className="py-16 text-center">
              <FileText className="w-12 h-12 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">No invoices found</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">Create your first invoice to get started</p>
              <Link href="/invoices/new">
                <Button size="sm" icon={<Plus className="w-4 h-4" />}>Create Invoice</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/50">
                      <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-6 py-3">Invoice</th>
                      <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-4 py-3">Client</th>
                      <th className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-4 py-3">Due Date</th>
                      <th className="text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-4 py-3">Amount</th>
                      <th className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-4 py-3">Status</th>
                      <th className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {invoices.map(inv => (
                      <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <Link href={`/invoices/${inv.id}`} className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                              #{inv.invoice_number}
                            </Link>
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{formatDate(inv.issue_date)}</p>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{inv.client?.name}</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500">{inv.client?.email}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm text-gray-700 dark:text-gray-300">{formatDate(inv.due_date)}</p>
                          {inv.status === 'overdue' && (
                            <p className="text-xs text-red-500 flex items-center gap-1 mt-0.5">
                              <AlertCircle className="w-3 h-3" /> Overdue
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(inv.total)}</p>
                          {parseFloat(String(inv.amount_paid)) > 0 && (
                            <p className="text-xs text-green-600 dark:text-green-400">
                              ₦{parseFloat(String(inv.amount_paid)).toLocaleString()} paid
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-center gap-1 relative">
                            <Link href={`/invoices/${inv.id}`} title="View">
                              <button className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                                <Eye className="w-4 h-4" />
                              </button>
                            </Link>
                            {inv.status === 'draft' && (
                              <button
                                onClick={() => sendMutation.mutate(inv.id)}
                                title="Send to client"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            )}
                            <button onClick={() => handleDownload(inv)} title="Download PDF" className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                              <Download className="w-4 h-4" />
                            </button>
                            <button onClick={() => duplicateMutation.mutate(inv.id)} title="Duplicate" className="p-1.5 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors">
                              <Copy className="w-4 h-4" />
                            </button>
                            {!['paid', 'partially_paid'].includes(inv.status) && (
                              <button
                                onClick={() => {
                                  if (confirm('Delete this invoice?')) deleteMutation.mutate(inv.id);
                                }}
                                title="Delete"
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {meta && meta.pages > 1 && (
                <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Showing {((page - 1) * 15) + 1}–{Math.min(page * 15, meta.total)} of {meta.total}
                  </p>
                  <div className="flex gap-2">
                    <button
                      disabled={page === 1}
                      onClick={() => setPage(p => p - 1)}
                      className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-700 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      Previous
                    </button>
                    <button
                      disabled={page >= meta.pages}
                      onClick={() => setPage(p => p + 1)}
                      className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-700 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
