'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Plus, Search, Users, Mail, Phone, Building2, Trash2, Edit2, BarChart2, TrendingUp } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { getClients, deleteClient, createClient } from '@/lib/queries';
import { formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { Client } from '@/types';

const PAYMENT_BEHAVIOR_COLORS = {
  on_time: 'text-green-600 bg-green-50 dark:bg-green-900/20',
  sometimes_late: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20',
  usually_late: 'text-red-600 bg-red-50 dark:bg-red-900/20',
  new: 'text-gray-600 bg-gray-50 dark:bg-gray-800',
};

export default function ClientsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', company: '', address: '' });
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['clients', { search, page }],
    queryFn: () => getClients({ search, page, limit: 15 }).then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteClient,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['clients'] }); toast.success('Client deleted'); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Delete failed'),
  });

  const createMutation = useMutation({
    mutationFn: createClient,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] });
      toast.success('Client added!');
      setShowForm(false);
      setFormData({ name: '', email: '', phone: '', company: '', address: '' });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to add client'),
  });

  const clients: Client[] = data?.data || [];
  const meta = data?.meta;

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Clients</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{meta?.total || 0} total clients</p>
          </div>
          <Button icon={<Plus className="w-4 h-4" />} onClick={() => setShowForm(true)}>
            Add Client
          </Button>
        </div>

        {/* Quick Add Form */}
        {showForm && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Add New Client</h3>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { key: 'name', label: 'Client Name', required: true, placeholder: 'John Doe' },
                { key: 'email', label: 'Email Address', placeholder: 'john@example.com' },
                { key: 'phone', label: 'Phone Number', placeholder: '+234 801 234 5678' },
                { key: 'company', label: 'Company', placeholder: 'Acme Ltd (optional)' },
                { key: 'address', label: 'Address', placeholder: 'Lagos, Nigeria' },
              ].map(field => (
                <div key={field.key} className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {field.label} {field.required && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    value={formData[field.key as keyof typeof formData]}
                    onChange={e => setFormData(p => ({ ...p, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-4">
              <Button
                loading={createMutation.isPending}
                onClick={() => createMutation.mutate(formData)}
              >
                Save Client
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search clients..."
            className="w-full pl-9 pr-4 py-2.5 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Client Cards Grid */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-48 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : clients.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 py-16 text-center">
            <Users className="w-12 h-12 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">No clients yet</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">Add your first client to start creating invoices</p>
            <Button size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setShowForm(true)}>Add Client</Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clients.map(client => (
              <div key={client.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                      {client.name[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{client.name}</p>
                      {client.company && <p className="text-xs text-gray-500 dark:text-gray-400">{client.company}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link href={`/clients/${client.id}`}>
                      <button className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                        <BarChart2 className="w-4 h-4" />
                      </button>
                    </Link>
                    <button
                      onClick={() => { if (confirm('Delete client?')) deleteMutation.mutate(client.id); }}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 mb-4">
                  {client.email && (
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <Mail className="w-3 h-3 flex-shrink-0" /><span className="truncate">{client.email}</span>
                    </div>
                  )}
                  {client.phone && (
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <Phone className="w-3 h-3 flex-shrink-0" />{client.phone}
                    </div>
                  )}
                </div>

                <div className="border-t border-gray-100 dark:border-gray-800 pt-3 grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Total Invoiced</p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(client.total_invoiced)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Outstanding</p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(client.outstanding_balance)}</p>
                  </div>
                </div>

                <div className="mt-3">
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${PAYMENT_BEHAVIOR_COLORS[client.payment_behavior]}`}>
                    {client.payment_behavior.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {meta && meta.pages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Previous
            </button>
            <span className="text-sm text-gray-500">Page {page} of {meta.pages}</span>
            <button
              disabled={page >= meta.pages}
              onClick={() => setPage(p => p + 1)}
              className="px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
