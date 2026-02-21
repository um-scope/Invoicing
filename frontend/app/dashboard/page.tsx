'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import {
  FileText, TrendingUp, Users, AlertCircle, Plus, ArrowRight,
  DollarSign, Receipt, Clock, BarChart2, ChevronRight, AlertTriangle
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { getDashboard } from '@/lib/queries';
import { formatCurrency, formatDate, MONTHS_SHORT } from '@/lib/utils';
import type { DashboardData } from '@/types';

const PIE_COLORS = { paid: '#16a34a', partially_paid: '#d97706', overdue: '#dc2626', sent: '#2563eb', draft: '#6b7280', viewed: '#7c3aed' };

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => getDashboard().then(r => r.data.data as DashboardData),
  });

  const revenueChartData = Array.from({ length: 6 }, (_, i) => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const m = d.getMonth() + 1;
    const y = d.getFullYear();
    const rev = data?.revenue_trend?.find(r => parseInt(r.month as unknown as string) === m && parseInt(r.year as unknown as string) === y);
    const exp = data?.expense_trend?.find(e => parseInt(e.month as unknown as string) === m && parseInt(e.year as unknown as string) === y);
    return {
      name: MONTHS_SHORT[m - 1],
      revenue: parseFloat(rev?.total as unknown as string || '0'),
      expenses: parseFloat(exp?.total as unknown as string || '0'),
    };
  });

  const pieData = data?.status_breakdown?.map(s => ({
    name: s.status.replace(/_/g, ' '),
    value: parseFloat(s.total as unknown as string || '0'),
  })) || [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">Here's what's happening with your business</p>
          </div>
          <Link href="/invoices/new">
            <Button icon={<Plus className="w-4 h-4" />}>New Invoice</Button>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Monthly Revenue"
            value={formatCurrency(data?.summary?.monthly_paid || 0)}
            subtitle="Payments received this month"
            icon={<TrendingUp className="w-6 h-6" />}
            color="green"
            loading={isLoading}
          />
          <StatCard
            title="Invoiced (Month)"
            value={formatCurrency(data?.summary?.monthly_invoiced || 0)}
            subtitle="Total invoiced this month"
            icon={<FileText className="w-6 h-6" />}
            color="blue"
            loading={isLoading}
          />
          <StatCard
            title="Outstanding"
            value={formatCurrency(data?.summary?.outstanding || 0)}
            subtitle="Awaiting payment"
            icon={<Clock className="w-6 h-6" />}
            color="yellow"
            loading={isLoading}
          />
          <StatCard
            title="Overdue"
            value={`${data?.summary?.overdue_count || 0} invoices`}
            subtitle="Past due date"
            icon={<AlertCircle className="w-6 h-6" />}
            color="red"
            loading={isLoading}
          />
        </div>

        {/* Second row stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Monthly Expenses"
            value={formatCurrency(data?.summary?.monthly_expenses || 0)}
            icon={<Receipt className="w-6 h-6" />}
            color="purple"
            loading={isLoading}
          />
          <StatCard
            title="Monthly Profit"
            value={formatCurrency(data?.summary?.monthly_profit || 0)}
            subtitle={`${data?.summary?.profit_margin || 0}% margin`}
            icon={<DollarSign className="w-6 h-6" />}
            color={parseFloat(String(data?.summary?.monthly_profit || 0)) >= 0 ? 'green' : 'red'}
            loading={isLoading}
          />
          <StatCard
            title="Total Clients"
            value={data?.summary?.total_clients || 0}
            icon={<Users className="w-6 h-6" />}
            color="blue"
            loading={isLoading}
          />
          <StatCard
            title="Late Payers"
            value={data?.late_payer_insights?.length || 0}
            subtitle="Clients with late payments"
            icon={<AlertTriangle className="w-6 h-6" />}
            color="yellow"
            loading={isLoading}
          />
        </div>

        {/* Charts */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Revenue vs Expenses */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Revenue vs Expenses</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Last 6 months</p>
              </div>
              <Link href="/reports" className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                Full Report <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {isLoading ? (
              <div className="h-56 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={revenueChartData}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false}
                    tickFormatter={(v) => `₦${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2.5} fill="url(#revGrad)" name="Revenue" />
                  <Area type="monotone" dataKey="expenses" stroke="#dc2626" strokeWidth={2} fill="url(#expGrad)" name="Expenses" />
                </AreaChart>
              </ResponsiveContainer>
            )}
            <div className="flex items-center gap-6 mt-2">
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-600" /><span className="text-xs text-gray-500 dark:text-gray-400">Revenue</span></div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500" /><span className="text-xs text-gray-500 dark:text-gray-400">Expenses</span></div>
            </div>
          </div>

          {/* Invoice Status Pie */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Invoice Status</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">By amount</p>
            {isLoading ? (
              <div className="h-40 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
            ) : pieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" paddingAngle={3}>
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={PIE_COLORS[entry.name.replace(/ /g, '_') as keyof typeof PIE_COLORS] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {pieData.slice(0, 4).map(entry => (
                    <div key={entry.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[entry.name.replace(/ /g, '_') as keyof typeof PIE_COLORS] || '#94a3b8' }} />
                        <span className="text-gray-600 dark:text-gray-400 capitalize">{entry.name}</span>
                      </div>
                      <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(entry.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                <BarChart2 className="w-8 h-8 mb-2" />
                <p className="text-sm">No data yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Invoices + Top Clients */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Invoices */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
              <h3 className="font-semibold text-gray-900 dark:text-white">Recent Invoices</h3>
              <Link href="/invoices" className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="px-6 py-4 flex items-center justify-between">
                    <div className="space-y-2">
                      <div className="h-4 w-32 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                      <div className="h-3 w-20 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                    </div>
                    <div className="h-4 w-16 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                  </div>
                ))
              ) : data?.recent_invoices?.length ? (
                data.recent_invoices.map(inv => (
                  <Link key={inv.id} href={`/invoices/${inv.id}`} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        #{inv.invoice_number}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{inv.client?.name} · Due {formatDate(inv.due_date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(inv.total)}</p>
                      <StatusBadge status={inv.status} />
                    </div>
                  </Link>
                ))
              ) : (
                <div className="px-6 py-10 text-center text-gray-400">
                  <FileText className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-sm">No invoices yet</p>
                  <Link href="/invoices/new" className="text-blue-600 text-xs hover:underline">Create your first invoice</Link>
                </div>
              )}
            </div>
          </div>

          {/* Top Clients */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
              <h3 className="font-semibold text-gray-900 dark:text-white">Top Clients</h3>
              <Link href="/clients" className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="px-6 py-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-28 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                      <div className="h-3 w-16 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                    </div>
                  </div>
                ))
              ) : data?.top_clients?.length ? (
                data.top_clients.map((tc, i) => (
                  <Link key={tc.client?.id || i} href={`/clients/${tc.client?.id}`} className="px-6 py-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                      {tc.client?.name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{tc.client?.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{tc.client?.email}</p>
                    </div>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white flex-shrink-0">
                      {formatCurrency(tc.total_paid)}
                    </span>
                  </Link>
                ))
              ) : (
                <div className="px-6 py-10 text-center text-gray-400">
                  <Users className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-sm">No clients yet</p>
                  <Link href="/clients/new" className="text-blue-600 text-xs hover:underline">Add your first client</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
