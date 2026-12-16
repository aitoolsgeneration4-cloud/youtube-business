import { useEffect, useState } from 'react';
import { ArrowRight, Check, Moon, Sun, PlaySquare } from 'lucide-react';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { AI_TOOLS, DEFAULT_PLANS, DEFAULT_SITE_CONTENT } from '../data/toolsCatalog';
import { getSiteConfigDoc } from '../lib/firestoreService';
import { PlanDefinition, SiteContentConfig } from '../types';
import { ResilientImage } from '../components/ResilientImage';

export function LandingPage() {
  const { navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { firebaseUser } = useAuth();
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const [plans, setPlans] = useState<PlanDefinition[]>(DEFAULT_PLANS);

  useEffect(() => {
    getSiteConfigDoc<SiteContentConfig>('content').then((res) => {
      if (res?.heroHeadline) setSiteContent(res);
    });
    getSiteConfigDoc<{ plans?: PlanDefinition[] }>('plans').then((res) => {
      if (res?.plans?.length) setPlans(res.plans);
    });
  }, []);

  const primaryAction = () => {
    navigate(firebaseUser ? '/dashboard' : '/auth');
  };

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="font-display text-lg font-bold tracking-tight text-neutral-950 dark:text-white whitespace-nowrap shrink-0"
          >
            TubeBusiness AI Studio
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600 dark:text-neutral-300">
            <a href="#tools" className="hover:text-neutral-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              AI Tools
            </a>
            <a href="#workflow" className="hover:text-neutral-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#pricing" className="hover:text-neutral-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <button
              onClick={() => navigate('/thumbnails')}
              className="hover:text-neutral-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Thumbnails
            </button>
          </nav>

          <div className="shrink-0">
            <button
              onClick={primaryAction}
              className="px-4 py-2 text-xs sm:text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
            >
              {firebaseUser ? 'Open Workspace' : siteContent.primaryCtaLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-red-600 dark:text-red-500 mb-3">
              YouTube Content, SEO & Business Operations
            </p>
            <h1
              className="font-display font-bold tracking-tight text-neutral-950 dark:text-white mb-5"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: 1.08, textWrap: 'balance' }}
            >
              {siteContent.heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-xl mb-8">
              {siteContent.heroSubheadline}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={primaryAction}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                {firebaseUser ? 'Go to Dashboard' : 'Start Free Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#tools"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0"
              >
                Explore 15 AI Tools
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900">
              <ResilientImage
                src="/src/assets/images/hero_creator_studio_1797410604609.jpg"
                alt="TubeBusiness AI Studio creator production desk"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Capability Strip below hero split */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-12 pt-10 border-t border-neutral-200 dark:border-neutral-800">
          <div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-neutral-950 dark:text-white">
              15 Tools
            </div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              Titles, scripts, SEO, thumbnails, and hooks
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-neutral-950 dark:text-white">
              16:9 Canvas
            </div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              Browser PNG compositor with brand colors
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-neutral-950 dark:text-white">
              OAuth Ready
            </div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              Official YouTube Data API v3 or manual export
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-neutral-950 dark:text-white">
              Zero Lock-In
            </div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              Replaceable Gemini, Hugging Face, or custom AI
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Bento Capabilities & Proof */}
      <section id="workflow" className="border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-neutral-950 dark:text-white mb-3">
              Every output inherits your business context
            </h2>
            <p className="text-neutral-600 dark:text-neutral-300 text-base">
              Save your channel niche, target audience, language, products, and brand colors once. Every script, description, promotion, and thumbnail adapts automatically.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden grid md:grid-cols-2">
              <div className="p-7 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">
                    01. Packaging & Visual Studio
                  </div>
                  <h3 className="text-xl font-semibold text-neutral-950 dark:text-white mb-3">
                    Thumbnails and titles built together
                  </h3>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    Generate 16:9 scenes with replaceable AI image providers, layer high-contrast headline typography directly in the browser, and export 1280×720 PNGs ready for upload.
                  </p>
                </div>
                <button
                  onClick={() => navigate(firebaseUser ? '/thumbnails' : '/auth')}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-red-600 hover:text-red-700"
                >
                  Open Thumbnail Studio <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="min-h-[220px]">
                <ResilientImage
                  src="/src/assets/images/showcase_thumbnail_tech_1797410604905.jpg"
                  alt="High contrast creator tech setup for YouTube thumbnails"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden flex flex-col">
              <div className="h-44">
                <ResilientImage
                  src="/src/assets/images/showcase_thumbnail_business_1797410606613.jpg"
                  alt="Creative agency planning YouTube channel calendar"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">
                    02. Channel & Business Growth
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-950 dark:text-white mb-2">
                    From calendar to YouTube publish
                  </h3>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300">
                    Plan videos, track views and CTR, create promotional CTAs, and publish via official YouTube OAuth or manual export kits.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Attributable Creator Proof */}
          <div className="mt-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-neutral-200 dark:border-neutral-800">
              <ResilientImage
                src="/src/assets/images/avatar_creator_founder_1797410608455.jpg"
                alt="Elena Rostova, Founder at Northwind Commerce Media"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1">
              <p className="text-sm sm:text-base text-neutral-800 dark:text-neutral-200 leading-relaxed mb-2">
                “Moving our weekly script outlines, description SEO, and promotional CTAs into TubeBusiness AI Studio cut pre-production from 6 hours to 45 minutes per video while keeping our B2B product messaging consistent across 38 uploads.”
              </p>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                Elena Rostova · Creative Director, Northwind Commerce Media · +42% average organic impressions in 90 days
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Complete 15 AI Tools Directory */}
      <section id="tools" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-neutral-950 dark:text-white mb-2">
              15 specialized AI tools built for YouTube businesses
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300">
              Focused on scripting, search discovery, thumbnail packaging, and business marketing—never cluttered with video timeline editors.
            </p>
          </div>
          <button
            onClick={primaryAction}
            className="text-sm font-medium text-red-600 hover:text-red-700 whitespace-nowrap shrink-0"
          >
            Launch all tools →
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {AI_TOOLS.map((tool) => (
            <button
              key={tool.id}
              onClick={() => navigate(firebaseUser ? `/tools/${tool.slug}` : '/auth')}
              className="text-left p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 bg-white dark:bg-neutral-950 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">
                  {tool.number} · {tool.category}
                </div>
                <h3 className="text-base font-semibold text-neutral-950 dark:text-white mb-1.5">
                  {tool.name}
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {tool.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Pricing Matrix */}
      <section id="pricing" className="border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-neutral-950 dark:text-white mb-2">
              Transparent plans for every stage
            </h2>
            <p className="text-neutral-600 dark:text-neutral-300 text-base">
              Start free with core SEO and scripting tools, or scale when your team needs higher generation quotas and business campaign kits.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-xl p-7 border bg-white dark:bg-neutral-950 flex flex-col justify-between ${
                  plan.id === 'pro'
                    ? 'border-red-600'
                    : 'border-neutral-200 dark:border-neutral-800'
                }`}
              >
                <div>
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                    {plan.audience}
                  </div>
                  <h3 className="text-xl font-bold text-neutral-950 dark:text-white mb-3">
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline gap-1 mb-6">
                    <span className="font-mono text-3xl font-bold tabular-nums text-neutral-950 dark:text-white">
                      ${plan.priceMonthly}
                    </span>
                    <span className="text-sm text-neutral-500 dark:text-neutral-400">/ month</span>
                  </div>
                  <ul className="space-y-3 text-sm text-neutral-700 dark:text-neutral-300 mb-8">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => navigate(firebaseUser ? '/pricing' : '/auth')}
                  className={`w-full py-2.5 px-4 text-sm font-medium rounded-lg transition-colors ${
                    plan.id === 'pro'
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'border border-neutral-300 dark:border-neutral-700 text-neutral-950 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                  }`}
                >
                  {plan.priceMonthly === 0 ? 'Get Started Free' : `Choose ${plan.name}`}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-2">
            <PlaySquare className="w-4 h-4 text-red-600" />
            <span>© {new Date().getFullYear()} TubeBusiness AI Studio. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6">
            <button onClick={() => navigate('/pricing')} className="hover:text-neutral-950 dark:hover:text-white">
              Pricing
            </button>
            <button onClick={() => navigate('/auth')} className="hover:text-neutral-950 dark:hover:text-white">
              Account
            </button>
            <button
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-neutral-950 dark:hover:text-white"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
