'use client';
import { useQuery, useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { Check, Zap, Crown, Building2, ArrowRight } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { getSubscriptionPlans, upgradeSubscription, getCurrentSubscription } from '@/lib/queries';
import toast from 'react-hot-toast';
import { useState } from 'react';

export default function SubscriptionPage() {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');

  const { data: plans } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: () => getSubscriptionPlans().then(r => r.data.data.plans),
  });

  const { data: current } = useQuery({
    queryKey: ['subscription'],
    queryFn: () => getCurrentSubscription().then(r => r.data.data),
  });

  const upgradeMutation = useMutation({
    mutationFn: ({ plan, cycle }: { plan: string; cycle: string }) => upgradeSubscription(plan, cycle),
    onSuccess: (res) => {
      const link = res.data.data.payment_link;
      if (link) window.location.href = link;
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to start upgrade'),
  });

  const planIcons = { free: <Zap className="w-5 h-5" />, pro: <Crown className="w-5 h-5" />, business: <Building2 className="w-5 h-5" /> };
  const planColors: Record<string, string> = {
    free: 'border-gray-200 dark:border-gray-800',
    pro: 'border-blue-500 shadow-xl shadow-blue-100 dark:shadow-blue-900/20',
    business: 'border-purple-500',
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Choose Your Plan</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Start free, upgrade when ready. Cancel anytime.</p>

          {/* Billing Toggle */}
          <div className="inline-flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 mt-6">
            {(['monthly', 'yearly'] as const).map(b => (
              <button
                key={b}
                onClick={() => setBilling(b)}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${billing === b ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}
              >
                {b.charAt(0).toUpperCase() + b.slice(1)}
                {b === 'yearly' && <span className="ml-1.5 text-xs text-green-600 font-bold">Save 17%</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Current Plan Banner */}
        {current && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className="w-5 h-5 text-blue-600" />
              <div>
                <p className="font-semibold text-blue-800 dark:text-blue-200 capitalize">
                  You're on the {current.plan} plan
                </p>
                <p className="text-sm text-blue-600 dark:text-blue-400">
                  {current.plan === 'free' ? `${current.invoice_limit} invoices limit` : 'Unlimited invoices'}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-blue-600 bg-blue-100 dark:bg-blue-900/40 px-3 py-1 rounded-full uppercase">
              {current.status}
            </span>
          </div>
        )}

        {/* Plans Grid */}
        <div className="grid md:grid-cols-3 gap-6">
          {(plans || []).map((plan: any) => {
            const isCurrentPlan = current?.plan === plan.id;
            const price = billing === 'yearly' ? plan.price.yearly * 0.83 : plan.price.monthly;

            return (
              <div key={plan.id} className={`relative bg-white dark:bg-gray-900 rounded-2xl border-2 p-6 ${planColors[plan.id]} transition-all`}>
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-600 to-blue-500 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">
                    MOST POPULAR
                  </div>
                )}

                <div className="flex items-center gap-2 mb-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${plan.id === 'pro' ? 'bg-blue-600 text-white' : plan.id === 'business' ? 'bg-purple-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'}`}>
                    {planIcons[plan.id as keyof typeof planIcons]}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white">{plan.name}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{plan.description}</p>
                  </div>
                </div>

                <div className="mb-6">
                  {plan.price.monthly === 0 ? (
                    <p className="text-3xl font-black text-gray-900 dark:text-white">Free</p>
                  ) : (
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black text-gray-900 dark:text-white">
                          ₦{price.toLocaleString()}
                        </span>
                        <span className="text-gray-500 dark:text-gray-400 text-sm">/month</span>
                      </div>
                      {billing === 'yearly' && (
                        <p className="text-xs text-green-600 font-medium">Billed ₦{(price * 12).toLocaleString()}/year</p>
                      )}
                    </div>
                  )}
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {plan.invoice_limit === 'Unlimited' ? '∞ Unlimited invoices' : `${plan.invoice_limit} invoices/month`}
                  </p>
                </div>

                <ul className="space-y-2.5 mb-6">
                  {plan.features.map((feat: string) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm">
                      <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-600 dark:text-gray-400">{feat}</span>
                    </li>
                  ))}
                </ul>

                {isCurrentPlan ? (
                  <button disabled className="w-full py-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 text-sm font-semibold cursor-not-allowed">
                    Current Plan
                  </button>
                ) : plan.price.monthly === 0 ? (
                  <button disabled className="w-full py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-500 text-sm font-semibold cursor-not-allowed">
                    Always Free
                  </button>
                ) : (
                  <Button
                    className="w-full"
                    variant={plan.id === 'pro' ? 'primary' : 'secondary'}
                    loading={upgradeMutation.isPending}
                    iconRight={<ArrowRight className="w-4 h-4" />}
                    onClick={() => upgradeMutation.mutate({ plan: plan.id, cycle: billing })}
                  >
                    Upgrade to {plan.name}
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        <div className="text-center text-sm text-gray-500 dark:text-gray-400">
          <p>All plans include SSL encryption, 99.9% uptime SLA, and Nigerian Naira billing.</p>
          <p className="mt-1">Payments processed securely via Paystack. Cancel anytime from your settings.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
