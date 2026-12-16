import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CalendarPlus,
  Check,
  Copy,
  Download,
  Sparkles,
} from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { AI_TOOLS, DEFAULT_PLANS } from '../data/toolsCatalog';
import { fetchAIStatus, generateAIImage, generateAIText, AIStatusResponse } from '../lib/apiClient';
import {
  createChannelItem,
  getSiteConfigDoc,
  incrementUserGenerationCount,
  recordDownload,
  recordGeneration,
  saveProject,
} from '../lib/firestoreService';
import { ToolToggleConfig } from '../types';
import { ThumbnailStudioPage } from './ThumbnailStudioPage';

export function AIToolWorkspacePage({ toolSlug }: { toolSlug: string }) {
  const tool = AI_TOOLS.find((t) => t.slug === toolSlug);
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const { navigate } = useRouter();

  const [topic, setTopic] = useState('');
  const [extra, setExtra] = useState('');
  const [tone, setTone] = useState(tool?.toneOptions?.[0] || 'Professional');
  const [useBusinessProfile, setUseBusinessProfile] = useState(true);
  const [provider, setProvider] = useState<'gemini' | 'openai-compatible'>('gemini');
  const [imageProvider, setImageProvider] = useState<'pollinations' | 'huggingface' | 'gemini-image'>('pollinations');
  const [statusInfo, setStatusInfo] = useState<AIStatusResponse | null>(null);
  const [disabled, setDisabled] = useState(false);

  const [loading, setLoading] = useState(false);
  const [outputText, setOutputText] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [usedModelLabel, setUsedModelLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setTopic('');
    setExtra('');
    setOutputText('');
    setImageDataUrl('');
    setError(null);
    setSavedMsg(null);
    setTone(tool?.toneOptions?.[0] || 'Professional');
  }, [toolSlug, tool]);

  useEffect(() => {
    fetchAIStatus()
      .then((info) => {
        setStatusInfo(info);
        setProvider(info.activeTextProvider);
        setImageProvider(info.activeImageProvider);
      })
      .catch(() => {});

    getSiteConfigDoc<ToolToggleConfig>('tools').then((res) => {
      if (tool && res?.disabledToolIds?.includes(tool.id)) {
        setDisabled(true);
      } else {
        setDisabled(false);
      }
    });
  }, [tool]);

  // Tool 5 uses dedicated Thumbnail Studio component
  if (toolSlug === 'thumbnail-generator') {
    return <ThumbnailStudioPage />;
  }

  if (!tool) {
    return (
      <SidebarLayout title="Tool Not Found" breadcrumb="TubeBusiness AI Studio / Tools">
        <div className="p-8 border border-neutral-200 dark:border-neutral-800 rounded-xl">
          <p className="text-sm text-neutral-600 dark:text-neutral-300 mb-4">
            The requested AI tool does not exist.
          </p>
          <button
            onClick={() => navigate('/tools')}
            className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg"
          >
            Back to All 15 Tools
          </button>
        </div>
      </SidebarLayout>
    );
  }

  const activePlan = DEFAULT_PLANS.find((p) => p.id === (profile?.plan || 'free')) || DEFAULT_PLANS[0];
  const quotaReached = (profile?.generationsUsed || 0) >= activePlan.generationLimit;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (disabled) {
      setError('This AI tool has been temporarily disabled by the platform administrator.');
      return;
    }
    if (quotaReached) {
      setError(
        `Monthly limit (${activePlan.generationLimit} generations) reached on your ${activePlan.name}. Upgrade your plan to continue.`
      );
      return;
    }

    setLoading(true);
    setError(null);
    setSavedMsg(null);
    try {
      const prompt = tool.buildPrompt(
        topic.trim(),
        extra.trim(),
        tone,
        useBusinessProfile ? profile || undefined : undefined
      );

      if (tool.kind === 'image') {
        const res = await generateAIImage({
          prompt,
          aspectRatio: '1:1',
          provider: imageProvider,
        });
        setImageDataUrl(res.imageDataUrl);
        setOutputText(`Generated 1:1 Post Image for: ${topic}\nStyle: ${tone}\nProvider: ${res.provider} (${res.model})`);
        setUsedModelLabel(`${res.provider} · ${res.model}`);
        await recordGeneration({
          ownerId: firebaseUser.uid,
          toolId: tool.id,
          toolName: tool.name,
          promptSummary: topic.slice(0, 480),
          outputText: `Image prompt: ${prompt.slice(0, 500)}`,
          provider: `${res.provider}/${res.model}`,
        });
      } else {
        const res = await generateAIText({
          toolId: tool.id,
          systemInstruction: tool.systemInstruction,
          prompt,
          preferredProvider: provider,
        });
        setOutputText(res.text);
        setUsedModelLabel(`${res.provider} · ${res.model}`);
        await recordGeneration({
          ownerId: firebaseUser.uid,
          toolId: tool.id,
          toolName: tool.name,
          promptSummary: topic.slice(0, 480),
          outputText: res.text,
          provider: `${res.provider}/${res.model}`,
        });
      }
      await incrementUserGenerationCount(firebaseUser.uid);
      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!outputText) return;
    await navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveProject = async () => {
    if (!firebaseUser || !outputText) return;
    await saveProject({
      ownerId: firebaseUser.uid,
      title: `${tool.shortName}: ${topic.slice(0, 80) || 'Draft'}`,
      toolId: tool.id,
      category: tool.category,
      status: 'ready',
      content: outputText,
    });
    setSavedMsg('Saved to Projects & History.');
  };

  const handleSendToChannel = async () => {
    if (!firebaseUser || !outputText) return;
    await createChannelItem({
      ownerId: firebaseUser.uid,
      title: topic.slice(0, 140) || `${tool.shortName} Draft`,
      description: outputText.slice(0, 4800),
      tags: tool.id === 'tags-generator' ? outputText.slice(0, 800) : '',
      status: 'idea',
      visibility: 'private',
    });
    setSavedMsg('Added to Channel Manager pipeline.');
  };

  const handleDownload = async () => {
    if (!firebaseUser) return;
    if (imageDataUrl) {
      const a = document.createElement('a');
      a.href = imageDataUrl;
      a.download = `${tool.slug}-${Date.now()}.png`;
      a.click();
      await recordDownload({
        ownerId: firebaseUser.uid,
        title: `${tool.shortName} — ${topic.slice(0, 80)}`,
        format: 'PNG',
        sourceTool: tool.id,
      });
      setSavedMsg('Image downloaded and recorded.');
      return;
    }
    if (!outputText) return;
    const blob = new Blob([outputText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tool.slug}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    await recordDownload({
      ownerId: firebaseUser.uid,
      title: `${tool.shortName} — ${topic.slice(0, 80)}`,
      format: 'TXT',
      sourceTool: tool.id,
    });
    setSavedMsg('Text file downloaded and recorded.');
  };

  return (
    <SidebarLayout
      title={tool.name}
      breadcrumb={`TubeBusiness AI Studio / Tools / ${tool.shortName}`}
    >
      <div className="grid lg:grid-cols-12 gap-8">
        {/* Input Form Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6">
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
              Tool {tool.number} · {tool.category}
            </div>
            <h2 className="text-lg font-bold text-neutral-950 dark:text-white mb-2">
              {tool.name}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
              {tool.description}
            </p>

            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  {tool.inputLabel}
                </label>
                <textarea
                  required
                  rows={4}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={tool.inputPlaceholder}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              {tool.secondaryLabel && (
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    {tool.secondaryLabel}
                  </label>
                  <input
                    type="text"
                    value={extra}
                    onChange={(e) => setExtra(e.target.value)}
                    placeholder={tool.secondaryPlaceholder}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                  />
                </div>
              )}

              {tool.toneOptions && (
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Style / Strategy
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                  >
                    {tool.toneOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  AI Provider
                </label>
                {tool.kind === 'image' ? (
                  <select
                    value={imageProvider}
                    onChange={(e) =>
                      setImageProvider(e.target.value as 'pollinations' | 'huggingface' | 'gemini-image')
                    }
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
                  >
                    <option value="pollinations">Pollinations Free Tier (No API Key)</option>
                    <option value="huggingface">
                      Hugging Face FLUX ({statusInfo?.providers.huggingface.configured ? 'Configured' : 'Needs Key'})
                    </option>
                    <option value="gemini-image">
                      Gemini Image ({statusInfo?.providers.geminiImage.configured ? 'Key Set' : 'Needs Paid Key'})
                    </option>
                  </select>
                ) : (
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as 'gemini' | 'openai-compatible')}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
                  >
                    <option value="gemini">
                      Gemini Free-Tier Model ({statusInfo?.providers.gemini.configured ? 'Ready' : 'Needs GEMINI_API_KEY'})
                    </option>
                    <option value="openai-compatible">
                      OpenAI-Compatible ({statusInfo?.providers.openaiCompatible.configured ? 'Ready' : 'Needs OPENAI_API_KEY'})
                    </option>
                  </select>
                )}
              </div>

              <label className="flex items-start gap-2.5 text-xs text-neutral-600 dark:text-neutral-400 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={useBusinessProfile}
                  onChange={(e) => setUseBusinessProfile(e.target.checked)}
                  className="mt-0.5 rounded accent-red-600"
                />
                <span>
                  Automatically apply saved Business Profile
                  {profile?.businessName ? ` (${profile.businessName})` : ' (set up in Business Profile)'}
                </span>
              </label>

              <button
                type="submit"
                disabled={loading || disabled}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? 'Generating...' : `Run ${tool.shortName}`}
              </button>
            </form>
          </div>
        </div>

        {/* Output Workspace Column */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 min-h-[420px] flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                  Generated Output
                </h3>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {usedModelLabel || 'Ready to generate'}
                </div>
              </div>

              {(outputText || imageDataUrl) && (
                <div className="flex flex-wrap items-center gap-2">
                  {outputText && (
                    <button
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  )}
                  <button
                    onClick={handleSaveProject}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    Save Project
                  </button>
                  <button
                    onClick={handleSendToChannel}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Add to Channel
                  </button>
                  <button
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                </div>
              )}
            </div>

            {savedMsg && (
              <div className="mb-4 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
                {savedMsg}
              </div>
            )}

            {error && (
              <div className="mb-4 p-4 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium mb-1">Provider Notice</div>
                  <p className="text-xs leading-relaxed">{error}</p>
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center py-16 text-sm text-neutral-500">
                Generating with {tool.kind === 'image' ? imageProvider : provider}...
              </div>
            ) : imageDataUrl ? (
              <div className="space-y-4">
                <div className="rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-800 max-w-md">
                  <img
                    src={imageDataUrl}
                    alt={topic}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto block"
                  />
                </div>
                <pre className="text-xs font-mono text-neutral-600 dark:text-neutral-400 whitespace-pre-wrap">
                  {outputText}
                </pre>
              </div>
            ) : outputText ? (
              <div className="flex-1 whitespace-pre-wrap text-sm leading-relaxed text-neutral-800 dark:text-neutral-200 font-sans">
                {outputText}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center py-16 text-center max-w-md mx-auto">
                <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 mb-1">
                  Enter your topic on the left to generate
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Outputs are generated live from your selected server AI provider and saved automatically to your account history.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
