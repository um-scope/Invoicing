'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import { Plus, Trash2, ChevronLeft, Save, Send, Calculator } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { getClients, createInvoice, getBusinessProfile } from '@/lib/queries';
import { formatCurrency } from '@/lib/utils';
import type { Client, InvoiceItem } from '@/types';

interface InvoiceForm {
  client_id: string;
  issue_date: string;
  due_date: string;
  currency: string;
  discount_type: string;
  discount_value: number;
  vat_rate: number;
  is_recurring: boolean;
  recurring_frequency: string;
  notes: string;
  terms: string;
  items: InvoiceItem[];
}

export default function NewInvoicePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [subtotal, setSubtotal] = useState(0);
  const [total, setTotal] = useState(0);

  const { data: clientsData } = useQuery({
    queryKey: ['clients', 'all'],
    queryFn: () => getClients({ limit: 100 }).then(r => r.data.data as Client[]),
  });

  const { data: profile } = useQuery({
    queryKey: ['businessProfile'],
    queryFn: () => getBusinessProfile().then(r => r.data.data),
  });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultDue = new Date();
  defaultDue.setDate(defaultDue.getDate() + (profile?.invoice_due_days || 14));

  const { register, handleSubmit, watch, control, setValue, formState: { errors } } = useForm<InvoiceForm>({
    defaultValues: {
      issue_date: new Date().toISOString().split('T')[0],
      due_date: defaultDue.toISOString().split('T')[0],
      currency: 'NGN',
      discount_type: '',
      discount_value: 0,
      vat_rate: 0,
      is_recurring: false,
      recurring_frequency: '',
      notes: '',
      terms: profile?.invoice_terms || '',
      items: [{ description: '', quantity: 1, unit_price: 0, unit: 'unit', total: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watchedItems = watch('items');
  const watchDiscount = watch('discount_value');
  const watchDiscountType = watch('discount_type');
  const watchVat = watch('vat_rate');

  // Calculate totals
  useEffect(() => {
    const sub = watchedItems.reduce((acc, item) => {
      return acc + ((parseFloat(String(item.quantity)) || 0) * (parseFloat(String(item.unit_price)) || 0));
    }, 0);
    setSubtotal(sub);

    let disc = 0;
    if (watchDiscountType === 'percentage') disc = (sub * (parseFloat(String(watchDiscount)) || 0)) / 100;
    else if (watchDiscountType === 'fixed') disc = parseFloat(String(watchDiscount)) || 0;

    const afterDisc = sub - disc;
    const vat = (afterDisc * (parseFloat(String(watchVat)) || 0)) / 100;
    setTotal(afterDisc + vat);
  }, [watchedItems, watchDiscount, watchDiscountType, watchVat]);

  const updateItemTotal = (index: number) => {
    const qty = parseFloat(String(watchedItems[index]?.quantity)) || 0;
    const price = parseFloat(String(watchedItems[index]?.unit_price)) || 0;
    setValue(`items.${index}.total`, qty * price);
  };

  const onSubmit = async (data: InvoiceForm, sendNow = false) => {
    if (!data.client_id) { toast.error('Please select a client'); return; }
    if (data.items.length === 0) { toast.error('Add at least one item'); return; }

    setLoading(true);
    try {
      const payload = {
        ...data,
        vat_rate: parseFloat(String(data.vat_rate)) || 0,
        discount_value: parseFloat(String(data.discount_value)) || 0,
        items: data.items.map(item => ({
          ...item,
          quantity: parseFloat(String(item.quantity)),
          unit_price: parseFloat(String(item.unit_price)),
          total: parseFloat(String(item.quantity)) * parseFloat(String(item.unit_price)),
        })),
      };

      const res = await createInvoice(payload);
      const invoice = res.data.data;

      if (sendNow) {
        const { sendInvoice } = await import('@/lib/queries');
        await sendInvoice(invoice.id);
        toast.success('Invoice created and sent! 🚀');
      } else {
        toast.success('Invoice created successfully!');
      }

      router.push(`/invoices/${invoice.id}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to create invoice');
    } finally {
      setLoading(false);
    }
  };

  const clients = clientsData || [];

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/invoices">
            <button className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">New Invoice</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Fill in the details below</p>
          </div>
        </div>

        <form onSubmit={handleSubmit((data) => onSubmit(data, false))} className="space-y-6">
          {/* Client & Dates */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Invoice Details</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Client <span className="text-red-500">*</span></label>
                <select
                  {...register('client_id', { required: true })}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a client...</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.name}{c.company ? ` – ${c.company}` : ''}</option>
                  ))}
                </select>
                {clients.length === 0 && (
                  <p className="text-xs text-gray-500">
                    No clients yet. <Link href="/clients/new" className="text-blue-600 hover:underline">Add a client first</Link>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Currency</label>
                <select
                  {...register('currency')}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="NGN">NGN – Nigerian Naira (₦)</option>
                  <option value="USD">USD – US Dollar ($)</option>
                  <option value="GBP">GBP – British Pound (£)</option>
                  <option value="EUR">EUR – Euro (€)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Issue Date</label>
                <input
                  type="date"
                  {...register('issue_date', { required: true })}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Due Date <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  {...register('due_date', { required: true })}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 dark:text-white">Line Items</h3>
              <button
                type="button"
                onClick={() => append({ description: '', quantity: 1, unit_price: 0, unit: 'unit', total: 0 })}
                className="flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 font-medium"
              >
                <Plus className="w-4 h-4" /> Add Item
              </button>
            </div>

            <div className="space-y-3">
              {/* Header row */}
              <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-2">
                <span className="col-span-5">Description</span>
                <span className="col-span-2 text-center">Qty</span>
                <span className="col-span-3 text-right">Unit Price</span>
                <span className="col-span-2 text-right">Total</span>
              </div>

              {fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-12 gap-2 items-start bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
                  <div className="col-span-5">
                    <input
                      {...register(`items.${index}.description`, { required: true })}
                      placeholder="Service description..."
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      {...register(`items.${index}.quantity`, { valueAsNumber: true, min: 0.01 })}
                      type="number"
                      step="0.01"
                      min="0.01"
                      onChange={(e) => {
                        setValue(`items.${index}.quantity`, parseFloat(e.target.value) || 0);
                        updateItemTotal(index);
                      }}
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      {...register(`items.${index}.unit_price`, { valueAsNumber: true })}
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      onChange={(e) => {
                        setValue(`items.${index}.unit_price`, parseFloat(e.target.value) || 0);
                        updateItemTotal(index);
                      }}
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-2">
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      {formatCurrency((parseFloat(String(watchedItems[index]?.quantity)) || 0) * (parseFloat(String(watchedItems[index]?.unit_price)) || 0))}
                    </span>
                    {fields.length > 1 && (
                      <button type="button" onClick={() => remove(index)} className="text-red-400 hover:text-red-600 flex-shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-6 ml-auto max-w-xs space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 dark:text-gray-400">Subtotal</span>
                <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(subtotal)}</span>
              </div>

              {/* Discount */}
              <div className="flex items-center gap-2">
                <select
                  {...register('discount_type')}
                  className="text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 px-2 py-1.5 focus:outline-none"
                >
                  <option value="">No Discount</option>
                  <option value="percentage">% Discount</option>
                  <option value="fixed">Fixed Discount</option>
                </select>
                {watchDiscountType && (
                  <input
                    type="number"
                    {...register('discount_value', { valueAsNumber: true })}
                    placeholder="0"
                    className="w-24 text-xs text-right rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-2 py-1.5 focus:outline-none"
                  />
                )}
              </div>

              {/* VAT */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500 dark:text-gray-400">VAT</span>
                  <input
                    type="number"
                    {...register('vat_rate', { valueAsNumber: true })}
                    placeholder="0"
                    step="0.5"
                    min="0"
                    max="100"
                    className="w-16 text-xs text-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-2 py-1.5 focus:outline-none"
                  />
                  <span className="text-xs text-gray-400">%</span>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-3 flex justify-between">
                <span className="font-bold text-gray-900 dark:text-white">Total</span>
                <span className="text-xl font-black text-blue-600 dark:text-blue-400">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          {/* Notes, Terms, Recurring */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Textarea
                label="Notes to Client"
                {...register('notes')}
                placeholder="Any additional information for your client..."
                rows={4}
              />
              <Textarea
                label="Payment Terms"
                {...register('terms')}
                placeholder="Payment terms and conditions..."
                rows={4}
              />
            </div>

            {/* Recurring */}
            <div className="mt-4 flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register('is_recurring')} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Recurring Invoice</span>
              </label>
              {watch('is_recurring') && (
                <select
                  {...register('recurring_frequency')}
                  className="text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select frequency</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                </select>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pb-6">
            <Link href="/invoices">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button
              type="submit"
              variant="secondary"
              loading={loading}
              icon={<Save className="w-4 h-4" />}
            >
              Save as Draft
            </Button>
            <Button
              type="button"
              loading={loading}
              icon={<Send className="w-4 h-4" />}
              onClick={handleSubmit(data => onSubmit(data, true))}
            >
              Save & Send
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
