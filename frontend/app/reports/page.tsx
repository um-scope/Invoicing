'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { getRevenueReport } from '@/lib/queries';
import { formatCurrency, MONTHS_SHORT } from '@/lib/utils';
import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

export default function ReportsPage() {
  const [year, setYear] = useState(new Date().getFullYear());

  const { data, isLoading } = useQuery({
    queryKey: ['revenue-report', year],
    queryFn: () => getRevenueReport(year).then(r => r.data.data),
  });

  const chartData = data?.months?.map((m: any) => ({
    month: MONTHS_SHORT[m.month - 1],
    Revenue: m.revenue,
    Expenses: m.expenses,
    Profit: m.profit,
  })) || [];

  const totals = data?.totals;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Financial Reports</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Annual business performance</p>
          </div>
          <select
            value={year}
            onChange={e => setYear(parseInt(e.target.value))}
            className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Revenue', value: totals?.revenue || 0, icon: TrendingUp, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
            { label: 'Total Expenses', value: totals?.expenses || 0, icon: TrendingDown, color: 'text-red-600 bg-red-50 dark:bg-red-900/20' },
            { label: 'Net Profit', value: totals?.profit || 0, icon: DollarSign, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
              </div>
              {isLoading ? (
                <div className="h-8 w-32 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
              ) : (
                <p className="text-2xl font-black text-gray-900 dark:text-white">{formatCurrency(value)}</p>
              )}
            </div>
          ))}
        </div>

        {/* Revenue vs Expenses Chart */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-6">Revenue vs Expenses ({year})</h3>
          {isLoading ? (
            <div className="h-72 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `₦${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="Revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expenses" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Profit Trend */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-6">Profit Trend ({year})</h3>
          {isLoading ? (
            <div className="h-56 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `₦${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Area type="monotone" dataKey="Profit" stroke="#16a34a" strokeWidth={2.5} fill="url(#profitGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Monthly Breakdown Table */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
          <div className="p-6 border-b border-gray-100 dark:border-gray-800">
            <h3 className="font-semibold text-gray-900 dark:text-white">Monthly Breakdown</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  {['Month', 'Revenue', 'Expenses', 'Profit', 'Margin'].map(h => (
                    <th key={h} className={`py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider ${h !== 'Month' ? 'text-right' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {data?.months?.map((m: any) => (
                  <tr key={m.month} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                    <td className="py-3 px-6 text-sm font-medium text-gray-900 dark:text-white">{m.month_name} {year}</td>
                    <td className="py-3 px-6 text-sm text-right text-green-600 font-medium">{formatCurrency(m.revenue)}</td>
                    <td className="py-3 px-6 text-sm text-right text-red-600 font-medium">{formatCurrency(m.expenses)}</td>
                    <td className={`py-3 px-6 text-sm text-right font-bold ${m.profit >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                      {formatCurrency(m.profit)}
                    </td>
                    <td className="py-3 px-6 text-sm text-right text-gray-500 dark:text-gray-400">
                      {m.revenue > 0 ? `${((m.profit / m.revenue) * 100).toFixed(1)}%` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
