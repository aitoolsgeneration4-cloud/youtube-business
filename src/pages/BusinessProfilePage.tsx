import React, { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { updateBusinessProfile } from '../lib/firestoreService';
import { BusinessInfo } from '../types';

export function BusinessProfilePage() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const [form, setForm] = useState<BusinessInfo>({
    businessName: '',
    businessCategory: '',
    targetAudience: '',
    country: '',
    language: 'English',
    channelDescription: '',
    productsOrServices: '',
    brandColors: '#0A0A0A, #FFFFFF, #DC2626',
    contentType: 'Educational & Tutorials',
    marketingGoals: '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setForm({
      businessName: profile.businessName || '',
      businessCategory: profile.businessCategory || '',
      targetAudience: profile.targetAudience || '',
      country: profile.country || '',
      language: profile.language || 'English',
      channelDescription: profile.channelDescription || '',
      productsOrServices: profile.productsOrServices || '',
      brandColors: profile.brandColors || '#0A0A0A, #FFFFFF, #DC2626',
      contentType: profile.contentType || 'Educational & Tutorials',
      marketingGoals: profile.marketingGoals || '',
    });
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await updateBusinessProfile(firebaseUser.uid, form);
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save business profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SidebarLayout
      title="Business Information System"
      breadcrumb="TubeBusiness AI Studio / Business Profile"
    >
      <div className="max-w-3xl">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-neutral-950 dark:text-white">
            Channel & Business Context
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            All 15 AI tools and promotional generators automatically read these details when creating titles, scripts, SEO tags, thumbnails, and ads.
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 sm:p-8 space-y-5"
        >
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Business or Channel Name
              </label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder="e.g., Northwind Commerce Studio"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Business Category
              </label>
              <input
                type="text"
                required
                value={form.businessCategory}
                onChange={(e) => setForm({ ...form, businessCategory: e.target.value })}
                placeholder="e.g., B2B SaaS, Ecommerce Education, Fitness Coaching"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Country / Primary Market
              </label>
              <input
                type="text"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                placeholder="e.g., United States, United Kingdom, Global"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Language
              </label>
              <input
                type="text"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                placeholder="e.g., English, Spanish, Arabic"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Content Type
              </label>
              <input
                type="text"
                value={form.contentType}
                onChange={(e) => setForm({ ...form, contentType: e.target.value })}
                placeholder="e.g., Tutorials, Case Studies, Product Reviews, Shorts"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Brand Colors
              </label>
              <input
                type="text"
                value={form.brandColors}
                onChange={(e) => setForm({ ...form, brandColors: e.target.value })}
                placeholder="e.g., #0A0A0A, #FFFFFF, #DC2626"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Target Audience
            </label>
            <input
              type="text"
              value={form.targetAudience}
              onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
              placeholder="e.g., Independent online store owners and digital marketing leads making $10k–$100k/mo"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Channel Description
            </label>
            <textarea
              rows={3}
              value={form.channelDescription}
              onChange={(e) => setForm({ ...form, channelDescription: e.target.value })}
              placeholder="Describe your channel mission, tone of voice, and what viewers learn when they subscribe."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Products or Services Offered
            </label>
            <textarea
              rows={2}
              value={form.productsOrServices}
              onChange={(e) => setForm({ ...form, productsOrServices: e.target.value })}
              placeholder="List courses, software, consulting packages, or physical products you promote in videos."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Marketing Goals
            </label>
            <textarea
              rows={2}
              value={form.marketingGoals}
              onChange={(e) => setForm({ ...form, marketingGoals: e.target.value })}
              placeholder="e.g., Grow subscribers to 50k, drive demo bookings, sell digital templates"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="w-4 h-4" /> Business profile saved and linked to all AI tools.
              </span>
            ) : (
              <span className="text-xs text-neutral-500">Saved privately in your Firestore account</span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Business Profile'}
            </button>
          </div>
        </form>
      </div>
    </SidebarLayout>
  );
}
