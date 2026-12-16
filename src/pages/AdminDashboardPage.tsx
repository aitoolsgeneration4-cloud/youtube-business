import React, { useEffect, useState } from 'react';
import { ShieldAlert, Check } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { AI_TOOLS, DEFAULT_PLANS, DEFAULT_SITE_CONTENT } from '../data/toolsCatalog';
import {
  adminCreatePaymentRecord,
  adminListAllGenerations,
  adminListPayments,
  adminListUsers,
  adminUpdateUser,
  getSiteConfigDoc,
  saveSiteConfigDoc,
} from '../lib/firestoreService';
import {
  AIStatusResponse,
  fetchAIStatus,
  updateServerProviders,
} from '../lib/apiClient';
import {
  GenerationRecord,
  PaymentRecord,
  PlanDefinition,
  PlanTier,
  SiteContentConfig,
  ToolToggleConfig,
  UserProfile,
} from '../types';

type AdminTab = 'users' | 'tools' | 'plans' | 'payments' | 'content' | 'providers';

export function AdminDashboardPage() {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [generations, setGenerations] = useState<GenerationRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [disabledToolIds, setDisabledToolIds] = useState<string[]>([]);
  const [plans, setPlans] = useState<PlanDefinition[]>(DEFAULT_PLANS);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const [aiStatus, setAiStatus] = useState<AIStatusResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Payment record entry state
  const [payEmail, setPayEmail] = useState('');
  const [payUid, setPayUid] = useState('');
  const [payPlan, setPayPlan] = useState<PlanTier>('pro');
  const [payCents, setPayCents] = useState(1900);

  const loadAdminData = async () => {
    if (!isAdmin) return;
    const [u, g, p, toolsCfg, plansCfg, contentCfg, status] = await Promise.all([
      adminListUsers().catch(() => []),
      adminListAllGenerations().catch(() => []),
      adminListPayments().catch(() => []),
      getSiteConfigDoc<ToolToggleConfig>('tools'),
      getSiteConfigDoc<{ plans?: PlanDefinition[] }>('plans'),
      getSiteConfigDoc<SiteContentConfig>('content'),
      fetchAIStatus().catch(() => null),
    ]);
    setUsers(u);
    setGenerations(g);
    setPayments(p);
    if (toolsCfg?.disabledToolIds) setDisabledToolIds(toolsCfg.disabledToolIds);
    if (plansCfg?.plans?.length) setPlans(plansCfg.plans);
    if (contentCfg?.heroHeadline) setSiteContent(contentCfg);
    if (status) setAiStatus(status);
  };

  useEffect(() => {
    loadAdminData();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <SidebarLayout title="Admin Console" breadcrumb="TubeBusiness AI Studio / Admin">
        <div className="p-8 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
              Administrator Authorization Required
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1">
              This console is restricted to verified platform administrators.
            </p>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const toggleTool = async (toolId: string) => {
    const next = disabledToolIds.includes(toolId)
      ? disabledToolIds.filter((id) => id !== toolId)
      : [...disabledToolIds, toolId];
    setDisabledToolIds(next);
    await saveSiteConfigDoc('tools', { disabledToolIds: next });
    notify('AI tool availability updated.');
  };

  const savePlans = async () => {
    await saveSiteConfigDoc('plans', { plans });
    notify('Subscription plan limits saved.');
  };

  const saveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSiteConfigDoc('content', { ...siteContent });
    notify('Website landing content updated.');
  };

  const handleSaveProviders = async (
    textProv: 'gemini' | 'openai-compatible',
    imgProv: 'pollinations' | 'huggingface' | 'gemini-image'
  ) => {
    await updateServerProviders({
      activeTextProvider: textProv,
      activeImageProvider: imgProv,
    });
    const refreshed = await fetchAIStatus();
    setAiStatus(refreshed);
    notify('Server AI provider preferences updated.');
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payEmail || !payUid) return;
    await adminCreatePaymentRecord({
      ownerId: payUid.trim(),
      userEmail: payEmail.trim(),
      planId: payPlan,
      amountCents: payCents,
      currency: 'USD',
      provider: 'Manual Invoice',
      status: 'succeeded',
    });
    setPayEmail('');
    setPayUid('');
    await loadAdminData();
    notify('Payment record saved.');
  };

  return (
    <SidebarLayout title="Admin Console" breadcrumb="TubeBusiness AI Studio / Admin">
      <div className="space-y-6">
        {/* Usage Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500">Registered Users</div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">{users.length}</div>
          </div>
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500">Active / Blocked</div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {users.filter((u) => u.status === 'active').length} /{' '}
              {users.filter((u) => u.status === 'blocked').length}
            </div>
          </div>
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500">Total AI Runs</div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">{generations.length}</div>
          </div>
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500">Payment Records</div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">{payments.length}</div>
          </div>
        </div>

        {notice && (
          <div className="px-4 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4" />
            {notice}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg w-fit">
          {[
            { id: 'users', label: 'Users' },
            { id: 'tools', label: 'AI Tools' },
            { id: 'plans', label: 'Subscription Plans' },
            { id: 'payments', label: 'Payments' },
            { id: 'content', label: 'Website Content' },
            { id: 'providers', label: 'AI Providers' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as AdminTab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Users Tab */}
        {tab === 'users' && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
                <tr>
                  <th className="py-3 px-4 font-medium">User / Email</th>
                  <th className="py-3 px-4 font-medium">Business</th>
                  <th className="py-3 px-4 font-medium">Plan</th>
                  <th className="py-3 px-4 font-medium">Runs</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {users.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-3 px-4">
                      <div className="font-medium text-neutral-950 dark:text-white">{u.displayName}</div>
                      <div className="text-neutral-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400">
                      {u.businessName || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.plan}
                        onChange={async (e) => {
                          await adminUpdateUser(u.uid, { plan: e.target.value as PlanTier });
                          await loadAdminData();
                          notify(`Updated ${u.email} plan.`);
                        }}
                        className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
                      >
                        <option value="free">Free</option>
                        <option value="pro">Pro</option>
                        <option value="business">Business</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">{u.generationsUsed}</td>
                    <td className="py-3 px-4 font-mono">{u.status}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={async () => {
                          const next = u.status === 'active' ? 'blocked' : 'active';
                          await adminUpdateUser(u.uid, { status: next });
                          await loadAdminData();
                          notify(`Account ${next}.`);
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-medium ${
                          u.status === 'active'
                            ? 'border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {u.status === 'active' ? 'Block' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* AI Tools Toggle Tab */}
        {tab === 'tools' && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 divide-y divide-neutral-200 dark:divide-neutral-800">
            {AI_TOOLS.map((tool) => {
              const enabled = !disabledToolIds.includes(tool.id);
              return (
                <div key={tool.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-neutral-950 dark:text-white">
                      {tool.number}. {tool.name}
                    </div>
                    <div className="text-xs text-neutral-500">{tool.category}</div>
                  </div>
                  <button
                    onClick={() => toggleTool(tool.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg ${
                      enabled
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                        : 'border border-neutral-300 dark:border-neutral-700 text-neutral-500'
                    }`}
                  >
                    {enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Plans Tab */}
        {tab === 'plans' && (
          <div className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              {plans.map((plan, idx) => (
                <div
                  key={plan.id}
                  className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-3"
                >
                  <div className="text-sm font-bold text-neutral-950 dark:text-white">{plan.name}</div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Monthly Price (USD)</label>
                    <input
                      type="number"
                      value={plan.priceMonthly}
                      onChange={(e) => {
                        const copy = [...plans];
                        copy[idx] = { ...plan, priceMonthly: Number(e.target.value || 0) };
                        setPlans(copy);
                      }}
                      className="w-full px-3 py-1.5 text-sm rounded border border-neutral-200 dark:border-neutral-800 bg-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Monthly AI Limit</label>
                    <input
                      type="number"
                      value={plan.generationLimit}
                      onChange={(e) => {
                        const copy = [...plans];
                        copy[idx] = { ...plan, generationLimit: Number(e.target.value || 0) };
                        setPlans(copy);
                      }}
                      className="w-full px-3 py-1.5 text-sm rounded border border-neutral-200 dark:border-neutral-800 bg-transparent"
                    />
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={savePlans}
              className="px-5 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg"
            >
              Save Plan Configuration
            </button>
          </div>
        )}

        {/* Payments Tab */}
        {tab === 'payments' && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddPayment}
              className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 grid sm:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block text-xs text-neutral-500 mb-1">User UID</label>
                <input
                  type="text"
                  required
                  value={payUid}
                  onChange={(e) => setPayUid(e.target.value)}
                  placeholder="uid..."
                  className="w-full px-3 py-1.5 text-xs rounded border border-neutral-200 dark:border-neutral-800 bg-transparent"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1">User Email</label>
                <input
                  type="email"
                  required
                  value={payEmail}
                  onChange={(e) => setPayEmail(e.target.value)}
                  placeholder="client@domain.com"
                  className="w-full px-3 py-1.5 text-xs rounded border border-neutral-200 dark:border-neutral-800 bg-transparent"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1">Plan</label>
                <select
                  value={payPlan}
                  onChange={(e) => setPayPlan(e.target.value as PlanTier)}
                  className="w-full px-3 py-1.5 text-xs rounded border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
                >
                  <option value="pro">Pro</option>
                  <option value="business">Business</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1">Amount (Cents)</label>
                <input
                  type="number"
                  value={payCents}
                  onChange={(e) => setPayCents(Number(e.target.value || 0))}
                  className="w-full px-3 py-1.5 text-xs rounded border border-neutral-200 dark:border-neutral-800 bg-transparent"
                />
              </div>
              <button
                type="submit"
                className="py-2 px-4 text-xs font-semibold bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-lg"
              >
                Log Invoice
              </button>
            </form>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-x-auto">
              {payments.length === 0 ? (
                <div className="p-6 text-sm text-neutral-500">No payment records recorded yet.</div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
                    <tr>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Plan</th>
                      <th className="py-3 px-4">Provider</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">{p.userEmail}</td>
                        <td className="py-3 px-4 font-mono">{p.planId}</td>
                        <td className="py-3 px-4">{p.provider}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          ${(p.amountCents / 100).toFixed(2)} {p.currency}
                        </td>
                        <td className="py-3 px-4">{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Website Content CMS Tab */}
        {tab === 'content' && (
          <form
            onSubmit={saveContent}
            className="max-w-2xl rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium mb-1.5">Landing Hero Headline</label>
              <input
                type="text"
                value={siteContent.heroHeadline}
                onChange={(e) => setSiteContent({ ...siteContent, heroHeadline: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Landing Hero Subheadline</label>
              <textarea
                rows={3}
                value={siteContent.heroSubheadline}
                onChange={(e) => setSiteContent({ ...siteContent, heroSubheadline: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Primary CTA Button Label</label>
              <input
                type="text"
                value={siteContent.primaryCtaLabel}
                onChange={(e) => setSiteContent({ ...siteContent, primaryCtaLabel: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg"
            >
              Publish Website Content
            </button>
          </form>
        )}

        {/* AI Providers Config Tab */}
        {tab === 'providers' && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-white mb-2">
                Active Text AI Provider
              </h3>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() =>
                    handleSaveProviders('gemini', aiStatus?.activeImageProvider || 'pollinations')
                  }
                  className={`px-4 py-2 text-xs font-medium rounded-lg border ${
                    aiStatus?.activeTextProvider === 'gemini'
                      ? 'border-red-600 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  Gemini (gemini-4-hydrogen) —{' '}
                  {aiStatus?.providers.gemini.configured ? 'Key Configured' : 'Needs GEMINI_API_KEY'}
                </button>
                <button
                  onClick={() =>
                    handleSaveProviders(
                      'openai-compatible',
                      aiStatus?.activeImageProvider || 'pollinations'
                    )
                  }
                  className={`px-4 py-2 text-xs font-medium rounded-lg border ${
                    aiStatus?.activeTextProvider === 'openai-compatible'
                      ? 'border-red-600 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  OpenAI-Compatible —{' '}
                  {aiStatus?.providers.openaiCompatible.configured
                    ? 'Key Configured'
                    : 'Needs OPENAI_API_KEY'}
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-white mb-2">
                Active Image AI Provider
              </h3>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() =>
                    handleSaveProviders(aiStatus?.activeTextProvider || 'gemini', 'pollinations')
                  }
                  className={`px-4 py-2 text-xs font-medium rounded-lg border ${
                    aiStatus?.activeImageProvider === 'pollinations'
                      ? 'border-red-600 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  Pollinations Free Tier (No Key Required)
                </button>
                <button
                  onClick={() =>
                    handleSaveProviders(aiStatus?.activeTextProvider || 'gemini', 'huggingface')
                  }
                  className={`px-4 py-2 text-xs font-medium rounded-lg border ${
                    aiStatus?.activeImageProvider === 'huggingface'
                      ? 'border-red-600 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  Hugging Face FLUX —{' '}
                  {aiStatus?.providers.huggingface.configured ? 'Configured' : 'Needs HUGGINGFACE_API_KEY'}
                </button>
                <button
                  onClick={() =>
                    handleSaveProviders(aiStatus?.activeTextProvider || 'gemini', 'gemini-image')
                  }
                  className={`px-4 py-2 text-xs font-medium rounded-lg border ${
                    aiStatus?.activeImageProvider === 'gemini-image'
                      ? 'border-red-600 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  Gemini Image —{' '}
                  {aiStatus?.providers.geminiImage.configured ? 'Key Set (Requires Billing)' : 'Needs Key'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
