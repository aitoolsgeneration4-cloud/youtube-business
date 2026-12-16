import React, { useEffect, useState } from 'react';
import { AlertCircle, Download, Megaphone, Sparkles } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { generateAIImage, generateAIText } from '../lib/apiClient';
import {
  incrementUserGenerationCount,
  listBusinessPromos,
  recordDownload,
  saveBusinessPromo,
} from '../lib/firestoreService';
import { BusinessPromoRecord } from '../types';

const CTA_OPTIONS = [
  'Shop Now',
  'Subscribe Now',
  'Contact Us',
  'Learn More',
  'Book Now',
  'Get Started',
];

export function BusinessPromoPage() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const [businessName, setBusinessName] = useState(profile?.businessName || '');
  const [offerDetails, setOfferDetails] = useState(profile?.productsOrServices || '');
  const [audience, setAudience] = useState(profile?.targetAudience || '');
  const [ctaType, setCtaType] = useState(CTA_OPTIONS[0]);
  const [includeImage, setIncludeImage] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    headline: string;
    productDescription: string;
    caption: string;
    hashtags: string;
    imageDataUrl?: string;
  } | null>(null);
  const [savedList, setSavedList] = useState<BusinessPromoRecord[]>([]);

  useEffect(() => {
    if (profile) {
      if (!businessName && profile.businessName) setBusinessName(profile.businessName);
      if (!offerDetails && profile.productsOrServices) setOfferDetails(profile.productsOrServices);
      if (!audience && profile.targetAudience) setAudience(profile.targetAudience);
    }
  }, [profile, businessName, offerDetails, audience]);

  useEffect(() => {
    if (!firebaseUser) return;
    listBusinessPromos(firebaseUser.uid).then(setSavedList).catch(() => {});
  }, [firebaseUser]);

  const handleGeneratePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setLoading(true);
    setError(null);

    try {
      const prompt = `Create a complete promotional marketing kit for "${businessName}".
Offer / Product: ${offerDetails}
Target Audience: ${audience || 'General business buyers'}
Primary Call-To-Action Button: ${ctaType}
Brand Colors: ${profile?.brandColors || 'Black, White, Red'}
Language: ${profile?.language || 'English'}

Return strictly valid JSON with keys:
- "headline": punchy promotional headline (max 12 words)
- "productDescription": clear 2-paragraph commercial product/service description
- "caption": engaging social & YouTube Community ad caption ending with "${ctaType}"
- "hashtags": 8 relevant marketing hashtags separated by spaces`;

      const aiRes = await generateAIText({
        toolId: 'business-promotion-suite',
        systemInstruction:
          'You are a B2B & creator commerce copywriter. Always return raw valid JSON with keys: headline, productDescription, caption, hashtags.',
        prompt,
      });

      let parsed = {
        headline: `${businessName} — ${ctaType}`,
        productDescription: aiRes.text,
        caption: aiRes.text,
        hashtags: '#YouTubeBusiness #CreatorMarketing',
      };
      try {
        const cleaned = aiRes.text.replace(/```json|```/g, '').trim();
        const obj = JSON.parse(cleaned);
        if (obj.headline) parsed = obj;
      } catch {
        // Fallback if model returned plain prose
      }

      let imageDataUrl: string | undefined;
      if (includeImage) {
        const imgRes = await generateAIImage({
          prompt: `Commercial marketing promotional graphic background for ${businessName}, ${offerDetails}, clean modern studio lighting, ${profile?.brandColors || 'obsidian black and crimson red'} accent, 1:1 square`,
          aspectRatio: '1:1',
        });
        imageDataUrl = imgRes.imageDataUrl;
      }

      setResult({ ...parsed, imageDataUrl });

      await saveBusinessPromo({
        ownerId: firebaseUser.uid,
        businessName: businessName || 'My Business',
        ctaType,
        headline: parsed.headline,
        caption: parsed.caption,
        productDescription: parsed.productDescription,
        hashtags: parsed.hashtags,
      });
      await incrementUserGenerationCount(firebaseUser.uid);
      await refreshProfile();
      const updated = await listBusinessPromos(firebaseUser.uid);
      setSavedList(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate promotional kit.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadBundle = async () => {
    if (!result || !firebaseUser) return;
    const text = [
      `BUSINESS: ${businessName}`,
      `CTA: ${ctaType}`,
      `HEADLINE: ${result.headline}`,
      '',
      'PRODUCT DESCRIPTION:',
      result.productDescription,
      '',
      'AD CAPTION:',
      result.caption,
      '',
      'HASHTAGS:',
      result.hashtags,
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `promo-kit-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    if (result.imageDataUrl) {
      const imgLink = document.createElement('a');
      imgLink.href = result.imageDataUrl;
      imgLink.download = `promo-image-${Date.now()}.png`;
      imgLink.click();
    }

    await recordDownload({
      ownerId: firebaseUser.uid,
      title: `Promo Kit: ${businessName}`,
      format: result.imageDataUrl ? 'TXT + PNG' : 'TXT',
      sourceTool: 'business-promo',
    });
  };

  return (
    <SidebarLayout
      title="AI Business Promotion"
      breadcrumb="TubeBusiness AI Studio / Business Promotion"
    >
      <div className="space-y-8">
        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleGeneratePromo}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-red-600">
                <Megaphone className="w-4 h-4" />
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  Campaign Details
                </h2>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Business Name
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g., Apex Design Systems"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Product, Service, or Offer
                </label>
                <textarea
                  required
                  rows={3}
                  value={offerDetails}
                  onChange={(e) => setOfferDetails(e.target.value)}
                  placeholder="Describe what you are promoting, pricing, or key benefits..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Target Audience
                </label>
                <input
                  type="text"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="e.g., Small retail business owners"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Call-to-Action Button
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CTA_OPTIONS.map((cta) => (
                    <button
                      type="button"
                      key={cta}
                      onClick={() => setCtaType(cta)}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                        ctaType === cta
                          ? 'bg-red-600 text-white border-red-600'
                          : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                      }`}
                    >
                      {cta}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={includeImage}
                  onChange={(e) => setIncludeImage(e.target.checked)}
                  className="accent-red-600"
                />
                <span>Also generate a 1:1 social promotional image</span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? 'Generating Campaign...' : 'Generate Promotion Kit'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 min-h-[420px]">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800 mb-5">
                <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                  Promotional Campaign Preview
                </h3>
                {result && (
                  <button
                    onClick={handleDownloadBundle}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Kit
                  </button>
                )}
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {result ? (
                <div className="space-y-5">
                  {result.imageDataUrl && (
                    <div className="max-w-xs rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-800">
                      <img src={result.imageDataUrl} alt={result.headline} className="w-full h-auto block" />
                    </div>
                  )}
                  <div>
                    <div className="text-xs text-neutral-500 mb-1">Promotional Headline</div>
                    <h4 className="text-lg font-bold text-neutral-950 dark:text-white">
                      {result.headline}
                    </h4>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500 mb-1">Advertising Caption</div>
                    <p className="text-sm text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap leading-relaxed">
                      {result.caption}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500 mb-1">Product Description</div>
                    <p className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap leading-relaxed">
                      {result.productDescription}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500 mb-1">Marketing Hashtags</div>
                    <p className="text-xs font-mono text-neutral-600 dark:text-neutral-400">
                      {result.hashtags}
                    </p>
                  </div>
                  <div className="pt-2">
                    <span className="inline-flex items-center px-5 py-2.5 text-xs font-semibold bg-red-600 text-white rounded-lg">
                      CTA Preview: {ctaType}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center text-sm text-neutral-500">
                  Enter your product or service on the left to generate promotional posts, product descriptions, ad captions, hashtags, and CTA copy.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Saved Campaigns */}
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6">
          <h3 className="text-base font-semibold text-neutral-950 dark:text-white mb-4">
            Saved Promotion Kits ({savedList.length})
          </h3>
          {savedList.length === 0 ? (
            <p className="text-sm text-neutral-500">No promotion kits saved yet.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {savedList.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800"
                >
                  <div className="text-xs text-neutral-500 mb-1">
                    {item.businessName} · CTA: {item.ctaType}
                  </div>
                  <div className="text-sm font-semibold text-neutral-950 dark:text-white mb-2">
                    {item.headline}
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-3">
                    {item.caption}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
