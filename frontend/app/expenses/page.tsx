'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Receipt, Tag, Trash2, TrendingDown } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { getExpenses, createExpense, deleteExpense, getExpenseSummary } from '@/lib/queries';
import { formatCurrency, formatDate, EXPENSE_CATEGORIES } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function ExpensesPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '', amount: '', category: 'other', description: '', expense_date: new Date().toISOString().split('T')[0], vendor: '',
  });
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['expenses', { category, page }],
    queryFn: () => getExpenses({ category, page, limit: 20 }).then(r => r.data),
  });

  const { data: summary } = useQuery({
    queryKey: ['expense-summary'],
    queryFn: () => getExpenseSummary({ year: new Date().getFullYear() }).then(r => r.data.data),
  });

  const createMutation = useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['expense-summary'] });
      toast.success('Expense recorded!');
      setShowForm(false);
      setForm({ title: '', amount: '', category: 'other', description: '', expense_date: new Date().toISOString().split('T')[0], vendor: '' });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to save'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteExpense,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expenses'] }); toast.success('Expense deleted'); },
  });

  const expenses = data?.data || [];
  const meta = data?.meta;
  const totalThisYear = summary?.by_category?.reduce((s: number, c: any) => s + parseFloat(c.total || 0), 0) || 0;

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Expenses</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Track your business expenses</p>
          </div>
          <Button icon={<Plus className="w-4 h-4" />} onClick={() => setShowForm(true)}>
            Add Expense
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="w-4 h-4 text-red-500" />
              <span className="text-sm text-gray-500 dark:text-gray-400">This Year</span>
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(totalThisYear)}</p>
          </div>
          {summary?.by_category?.slice(0, 3).map((c: any) => (
            <div key={c.category} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2 capitalize">{c.category.replace(/_/g, ' ')}</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{formatCurrency(c.total)}</p>
              <p className="text-xs text-gray-400 mt-1">{c.count} entries</p>
            </div>
          ))}
        </div>

        {/* Quick Add Form */}
        {showForm && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Record Expense</h3>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { key: 'title', label: 'Title', placeholder: 'e.g. Monthly Rent', required: true },
                { key: 'amount', label: 'Amount (₦)', placeholder: '0.00', type: 'number', required: true },
                { key: 'expense_date', label: 'Date', type: 'date', required: true },
                { key: 'vendor', label: 'Vendor/Payee', placeholder: 'Who did you pay?' },
                { key: 'description', label: 'Description', placeholder: 'Optional notes...' },
              ].map(field => (
                <div key={field.key} className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {field.label}{field.required && <span className="text-red-500"> *</span>}
                  </label>
                  <input
                    type={field.type || 'text'}
                    value={form[field.key as keyof typeof form]}
                    onChange={e => setForm(p => ({ ...p, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Category *</label>
                <select
                  value={form.category}
                  onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {EXPENSE_CATEGORIES.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <Button
                loading={createMutation.isPending}
                onClick={() => createMutation.mutate(form as any)}
              >
                Save Expense
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setCategory('')}
            className={`whitespace-nowrap px-3 py-2 text-sm rounded-lg font-medium transition-all ${!category ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
          >
            All
          </button>
          {EXPENSE_CATEGORIES.map(c => (
            <button
              key={c.value}
              onClick={() => setCategory(c.value)}
              className={`whitespace-nowrap px-3 py-2 text-sm rounded-lg font-medium transition-all ${category === c.value ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Expenses List */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
          {isLoading ? (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-40 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                    <div className="h-3 w-24 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                  </div>
                  <div className="h-5 w-24 bg-gray-100 dark:bg-gray-800 rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : expenses.length === 0 ? (
            <div className="py-16 text-center">
              <Receipt className="w-12 h-12 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">No expenses found</p>
              <Button size="sm" className="mt-4" icon={<Plus className="w-4 h-4" />} onClick={() => setShowForm(true)}>
                Add First Expense
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {expenses.map((exp: any) => (
                <div key={exp.id} className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                  <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Tag className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{exp.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(exp.expense_date)}</span>
                      <span className="text-gray-300 dark:text-gray-700">·</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">{exp.category?.replace(/_/g, ' ')}</span>
                      {exp.vendor && (
                        <>
                          <span className="text-gray-300 dark:text-gray-700">·</span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{exp.vendor}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(exp.amount)}</p>
                  </div>
                  <button
                    onClick={() => { if (confirm('Delete?')) deleteMutation.mutate(exp.id); }}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
