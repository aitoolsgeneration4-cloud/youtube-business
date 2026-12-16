import { useEffect, useState } from 'react';
import { AlertCircle, Check } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_PLANS } from '../data/toolsCatalog';
import { createStripeCheckout, fetchPaymentStatus } from '../lib/apiClient';
import { getSiteConfigDoc } from '../lib/firestoreService';
import { PlanDefinition } from '../types';

export function PricingPage() {
  const { profile } = useAuth();
  const [plans, setPlans] = useState<PlanDefinition[]>(DEFAULT_PLANS);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  useEffect(() => {
    getSiteConfigDoc<{ plans?: PlanDefinition[] }>('plans').then((res) => {
      if (res?.plans?.length) setPlans(res.plans);
    });
    fetchPaymentStatus()
      .then((res) => {
        setStripeConfigured(res.configured);
        setStatusMessage(res.message);
      })
      .catch(() => {});
  }, []);

  const handleUpgrade = async (planId: 'pro' | 'business') => {
    setError(null);
    setBusyPlan(planId);
    try {
      const { url } = await createStripeCheckout(planId);
      window.location.assign(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize checkout.');
    } finally {
      setBusyPlan(null);
    }
  };

  return (
    <SidebarLayout
      title="Subscription Plans & Upgrades"
      breadcrumb="TubeBusiness AI Studio / Pricing"
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-neutral-950 dark:text-white">
              Current Plan: {(profile?.plan || 'free').toUpperCase()}
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
              {statusMessage || 'Checking payment gateway configuration...'}
            </p>
          </div>
          <div className="text-xs font-mono text-neutral-600 dark:text-neutral-400">
            Gateway: {stripeConfigured ? 'Stripe Active' : 'Pending Configuration'}
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isCurrent = (profile?.plan || 'free') === plan.id;
            return (
              <div
                key={plan.id}
                className={`rounded-xl p-7 border bg-white dark:bg-neutral-950 flex flex-col justify-between ${
                  plan.id === 'pro'
                    ? 'border-red-600'
                    : 'border-neutral-200 dark:border-neutral-800'
                }`}
              >
                <div>
                  <div className="text-xs text-neutral-500 mb-1">{plan.audience}</div>
                  <h2 className="text-xl font-bold text-neutral-950 dark:text-white mb-2">
                    {plan.name}
                  </h2>
                  <div className="flex items-baseline gap-1 mb-5">
                    <span className="font-mono text-3xl font-bold tabular-nums">${plan.priceMonthly}</span>
                    <span className="text-xs text-neutral-500">/ month</span>
                  </div>
                  <div className="text-xs font-mono text-neutral-600 dark:text-neutral-400 pb-4 mb-4 border-b border-neutral-200 dark:border-neutral-800">
                    {plan.generationLimit} AI runs / mo · {plan.projectLimit} projects
                  </div>
                  <ul className="space-y-2.5 text-sm text-neutral-700 dark:text-neutral-300 mb-8">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isCurrent ? (
                  <div className="w-full py-2.5 px-4 text-center text-xs font-semibold rounded-lg bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300">
                    Active Plan
                  </div>
                ) : plan.id === 'free' ? (
                  <div className="w-full py-2.5 px-4 text-center text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-500">
                    Base Tier
                  </div>
                ) : (
                  <button
                    onClick={() => handleUpgrade(plan.id as 'pro' | 'business')}
                    disabled={busyPlan === plan.id}
                    className={`w-full py-2.5 px-4 text-xs font-semibold rounded-lg transition-colors ${
                      plan.id === 'pro'
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90'
                    }`}
                  >
                    {busyPlan === plan.id ? 'Starting Checkout...' : `Upgrade to ${plan.name}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </SidebarLayout>
  );
}
