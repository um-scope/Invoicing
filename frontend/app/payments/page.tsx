'use client';
import { useQuery } from '@tanstack/react-query';
import { CreditCard, Check, AlertCircle, Building2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatusBadge } from '@/components/ui/Badge';
import { getPayments } from '@/lib/queries';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useState } from 'react';

export default function PaymentsPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['payments', page],
    queryFn: () => getPayments({ page, limit: 20 }).then(r => r.data),
  });

  const payments = data?.data || [];
  const meta = data?.meta;

  const providerLogos: Record<string, string> = {
    paystack: '🟢',
    flutterwave: '🔵',
    bank_transfer: '🏦',
    cash: '💵',
  };

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Payments</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">{meta?.total || 0} total transactions</p>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
          {isLoading ? (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-48 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                    <div className="h-3 w-32 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                  </div>
                  <div className="h-6 w-24 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : payments.length === 0 ? (
            <div className="py-16 text-center">
              <CreditCard className="w-12 h-12 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">No payments yet</p>
              <p className="text-sm text-gray-400 dark:text-gray-500">Payments will appear here once clients pay their invoices</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-800/50">
                  <tr>
                    {['Transaction', 'Invoice', 'Client', 'Provider', 'Amount', 'Date', 'Status'].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-5 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {payments.map((p: any) => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-xs font-mono text-gray-500 dark:text-gray-400 truncate max-w-[100px]">
                          {p.provider_reference || p.id.slice(0, 8)}...
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                          #{p.invoice?.invoice_number || 'N/A'}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-gray-900 dark:text-white">{p.client?.name || 'N/A'}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">{p.client?.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm capitalize">
                          {providerLogos[p.provider] || '💳'} {p.provider?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(p.amount)}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-gray-700 dark:text-gray-300">{formatDate(p.payment_date)}</p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={p.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.pages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Page {page} of {meta.pages} ({meta.total} total)
              </p>
              <div className="flex gap-2">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-700 disabled:opacity-50">Previous</button>
                <button disabled={page >= meta.pages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-700 disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
