'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, Upload, Save, CreditCard, Bell, Users, Shield, Palette } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { getBusinessProfile, updateBusinessProfile, getCurrentSubscription } from '@/lib/queries';
import { formatCurrency, formatDate, NIGERIAN_STATES } from '@/lib/utils';
import toast from 'react-hot-toast';
import Link from 'next/link';

const TABS = [
  { id: 'business', label: 'Business Profile', icon: Building2 },
  { id: 'billing', label: 'Billing & Plan', icon: CreditCard },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('business');
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['businessProfile'],
    queryFn: () => getBusinessProfile().then(r => r.data.data),
  });

  const { data: subscription } = useQuery({
    queryKey: ['subscription'],
    queryFn: () => getCurrentSubscription().then(r => r.data.data),
  });

  const [form, setForm] = useState<Record<string, string | boolean>>({});

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => updateBusinessProfile(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['businessProfile'] });
      toast.success('Business profile updated!');
    },
    onError: () => toast.error('Failed to update profile'),
  });

  const profileData = { ...profile, ...form };

  const handleChange = (key: string, value: string | boolean) => {
    setForm(p => ({ ...p, [key]: value }));
  };

  const handleSave = () => {
    updateMutation.mutate({ ...profileData, ...form });
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage your business profile and preferences</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200 dark:border-gray-800">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all ${
                activeTab === id
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Icon className="w-4 h-4" />{label}
            </button>
          ))}
        </div>

        {activeTab === 'business' && (
          <div className="space-y-6">
            {/* Business Info */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Business Information</h3>
              <div className="grid md:grid-cols-2 gap-4">
                {[
                  { key: 'business_name', label: 'Business Name', required: true },
                  { key: 'email', label: 'Business Email', type: 'email' },
                  { key: 'phone', label: 'Phone Number' },
                  { key: 'website', label: 'Website', placeholder: 'https://yourbusiness.com' },
                  { key: 'address', label: 'Business Address' },
                  { key: 'city', label: 'City' },
                ].map(field => (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {field.label}{field.required && <span className="text-red-500"> *</span>}
                    </label>
                    <input
                      type={field.type || 'text'}
                      value={String(profileData?.[field.key] || '')}
                      onChange={e => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">State</label>
                  <select
                    value={String(profileData?.state || 'Lagos')}
                    onChange={e => handleChange('state', e.target.value)}
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Invoice Settings */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Invoice Settings</h3>
              <div className="grid md:grid-cols-3 gap-4 mb-4">
                {[
                  { key: 'invoice_prefix', label: 'Invoice Prefix', placeholder: 'INV' },
                  { key: 'invoice_due_days', label: 'Default Due Days', type: 'number', placeholder: '14' },
                  { key: 'currency', label: 'Currency' },
                ].map(field => (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{field.label}</label>
                    {field.key === 'currency' ? (
                      <select
                        value={String(profileData?.currency || 'NGN')}
                        onChange={e => handleChange('currency', e.target.value)}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {['NGN', 'USD', 'GBP', 'EUR'].map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    ) : (
                      <input
                        type={field.type || 'text'}
                        value={String(profileData?.[field.key] || '')}
                        onChange={e => handleChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* VAT toggle */}
              <div className="flex items-center justify-between py-3 border-t border-gray-100 dark:border-gray-800">
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Enable VAT (7.5% Nigeria)</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Auto-add VAT to all invoices</p>
                </div>
                <button
                  onClick={() => handleChange('vat_enabled', !profileData?.vat_enabled)}
                  className={`w-12 h-6 rounded-full transition-all ${profileData?.vat_enabled ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'}`}
                >
                  <span className={`block w-5 h-5 rounded-full bg-white shadow transition-all ${profileData?.vat_enabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>

            {/* Bank Details */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Bank Account Details</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">This will appear on your invoices for bank transfer payments.</p>
              <div className="grid md:grid-cols-2 gap-4">
                {[
                  { key: 'bank_name', label: 'Bank Name', placeholder: 'e.g. First Bank' },
                  { key: 'bank_account_name', label: 'Account Name' },
                  { key: 'bank_account_number', label: 'Account Number' },
                  { key: 'bank_sort_code', label: 'Sort Code (optional)' },
                ].map(field => (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{field.label}</label>
                    <input
                      value={String(profileData?.[field.key] || '')}
                      onChange={e => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                loading={updateMutation.isPending}
                icon={<Save className="w-4 h-4" />}
                onClick={handleSave}
              >
                Save Changes
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'billing' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Current Plan</h3>
              <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                <div>
                  <p className="text-lg font-bold text-blue-700 dark:text-blue-300 capitalize">
                    {subscription?.plan || 'Free'} Plan
                  </p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    Status: {subscription?.status || 'active'}
                    {subscription?.ends_at && ` · Renews ${formatDate(subscription.ends_at)}`}
                  </p>
                </div>
                <Link href="/subscription">
                  <Button variant="secondary" size="sm">Upgrade Plan</Button>
                </Link>
              </div>

              {/* Features */}
              <div className="mt-4 grid grid-cols-2 gap-2">
                {Object.entries(subscription?.features || {}).map(([key, enabled]) => (
                  <div key={key} className="flex items-center gap-2 text-sm">
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center ${enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                      {enabled ? '✓' : '×'}
                    </div>
                    <span className={enabled ? 'text-gray-700 dark:text-gray-300' : 'text-gray-400'}>
                      {key.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Notification Preferences</h3>
            <div className="space-y-4">
              {[
                { key: 'email', label: 'Email Notifications', desc: 'Receive payment & invoice notifications by email' },
                { key: 'sms', label: 'SMS Notifications', desc: 'Get SMS alerts for payments received' },
                { key: 'whatsapp', label: 'WhatsApp Notifications', desc: 'Receive updates on WhatsApp (Pro plan)' },
                { key: 'push', label: 'Push Notifications', desc: 'Browser push notifications for real-time updates' },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{desc}</p>
                  </div>
                  <button className="w-12 h-6 rounded-full bg-blue-600">
                    <span className="block w-5 h-5 rounded-full bg-white shadow translate-x-6" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
