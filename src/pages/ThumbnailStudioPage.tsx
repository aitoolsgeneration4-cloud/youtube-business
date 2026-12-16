import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Download, Sparkles, Type } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { generateAIImage, fetchAIStatus, AIStatusResponse } from '../lib/apiClient';
import { recordDownload, recordGeneration, incrementUserGenerationCount } from '../lib/firestoreService';

const STYLES = [
  'Minimalist Editorial',
  'High-Contrast Tech Studio',
  'Bold Business Authority',
  'Clean Documentary Frame',
];

const COLOR_PRESETS = [
  { name: 'YouTube Crimson', bg: '#0A0A0A', accent: '#DC2626', text: '#FFFFFF' },
  { name: 'Editorial Ivory', bg: '#F5F5F4', accent: '#DC2626', text: '#0A0A0A' },
  { name: 'Obsidian Gold', bg: '#09090B', accent: '#F59E0B', text: '#FFFFFF' },
  { name: 'Slate Cobalt', bg: '#0F172A', accent: '#2563EB', text: '#FFFFFF' },
];

export function ThumbnailStudioPage() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [videoTitle, setVideoTitle] = useState('3 Pricing Mistakes Costing You Clients');
  const [badgeLabel, setBadgeLabel] = useState('2026 CASE STUDY');
  const [sceneDesc, setSceneDesc] = useState(
    'Minimalist dark studio desk with cinema microphone and soft dramatic key lighting'
  );
  const [style, setStyle] = useState(STYLES[0]);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '1:1'>('16:9');
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [provider, setProvider] = useState<'pollinations' | 'huggingface' | 'gemini-image'>('pollinations');
  const [statusInfo, setStatusInfo] = useState<AIStatusResponse | null>(null);

  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchAIStatus()
      .then((info) => {
        setStatusInfo(info);
        setProvider(info.activeImageProvider);
      })
      .catch(() => {});
  }, []);

  // Draw live Canvas Thumbnail Preview (1280x720 for 16:9 or 1080x1080 for 1:1)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1280;
    const height = aspectRatio === '16:9' ? 720 : 1280;
    canvas.width = width;
    canvas.height = height;

    const preset = COLOR_PRESETS[paletteIdx];

    const renderFrame = (img?: HTMLImageElement) => {
      ctx.fillStyle = preset.bg;
      ctx.fillRect(0, 0, width, height);

      if (img) {
        const scale = Math.max(width / img.width, height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);

        // Contrast scrim on left side for crisp text legibility
        const grad = ctx.createLinearGradient(0, 0, width * 0.85, 0);
        grad.addColorStop(0, 'rgba(10,10,10,0.88)');
        grad.addColorStop(0.6, 'rgba(10,10,10,0.52)');
        grad.addColorStop(1, 'rgba(10,10,10,0.12)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else {
        // Clean architectural grid background when composing locally before AI background
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 2;
        for (let x = 0; x < width; x += 80) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = 0; y < height; y += 80) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      }

      // Accent top bar
      ctx.fillStyle = preset.accent;
      ctx.fillRect(72, 92, 110, 10);

      // Kicker label
      if (badgeLabel.trim()) {
        ctx.fillStyle = img ? '#F5F5F5' : preset.accent;
        ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(badgeLabel.trim().toUpperCase(), 72, 152);
      }

      // Headline text wrap
      ctx.fillStyle = img ? '#FFFFFF' : preset.text;
      ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';
      const words = (videoTitle || 'Your Video Headline').split(' ');
      const lines: string[] = [];
      let currentLine = '';
      const maxTextWidth = width * 0.68;

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width > maxTextWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      let startY = badgeLabel.trim() ? 255 : 210;
      for (const line of lines.slice(0, 4)) {
        ctx.fillText(line, 72, startY);
        startY += 102;
      }

      // Brand footer watermark
      if (profile?.businessName) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.font = '600 28px "DM Sans", sans-serif';
        ctx.fillText(profile.businessName, 72, height - 64);
      }
    };

    if (bgImageUrl) {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => renderFrame(image);
      image.onerror = () => renderFrame();
      image.src = bgImageUrl;
    } else {
      renderFrame();
    }
  }, [videoTitle, badgeLabel, aspectRatio, paletteIdx, bgImageUrl, profile]);

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const prompt = `YouTube thumbnail background image, ${aspectRatio} aspect ratio, ${style} photography, ${sceneDesc}. Topic context: ${videoTitle}. Brand colors: ${profile?.brandColors || COLOR_PRESETS[paletteIdx].accent}. Clean composition with darker negative space on the left for bold headline typography, no text inside image.`;

      const res = await generateAIImage({
        prompt,
        aspectRatio,
        provider,
      });
      setBgImageUrl(res.imageDataUrl);
      setNotice(`Background generated via ${res.provider} (${res.model}). Composite text updated.`);

      await recordGeneration({
        ownerId: firebaseUser.uid,
        toolId: 'thumbnail-generator',
        toolName: 'AI Thumbnail Image Generator',
        promptSummary: `${videoTitle} — ${sceneDesc}`.slice(0, 480),
        outputText: `Generated ${aspectRatio} background via ${res.provider}`,
        provider: `${res.provider}/${res.model}`,
      });
      await incrementUserGenerationCount(firebaseUser.uid);
      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thumbnail image generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !firebaseUser) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `thumbnail-${Date.now()}.png`;
    a.click();

    await recordDownload({
      ownerId: firebaseUser.uid,
      title: `Thumbnail: ${videoTitle.slice(0, 120)}`,
      format: 'PNG',
      sourceTool: 'thumbnail-generator',
    });
    setNotice('1280×720 PNG downloaded and logged in Download History.');
  };

  return (
    <SidebarLayout
      title="AI Thumbnail Studio"
      breadcrumb="TubeBusiness AI Studio / Thumbnail Generator"
    >
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5">
          <form
            onSubmit={handleGenerateImage}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
              Thumbnail Configuration
            </h2>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Video Title (Canvas Headline)
              </label>
              <input
                type="text"
                required
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Top Kicker / Tag Line (Optional)
              </label>
              <input
                type="text"
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                AI Background Scene Description
              </label>
              <textarea
                required
                rows={3}
                value={sceneDesc}
                onChange={(e) => setSceneDesc(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Image Style
                </label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
                >
                  {STYLES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Aspect Ratio
                </label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as '16:9' | '1:1')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white"
                >
                  <option value="16:9">16:9 (YouTube Thumbnail)</option>
                  <option value="1:1">1:1 (Community Post)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Brand Color Preset
              </label>
              <div className="grid grid-cols-2 gap-2">
                {COLOR_PRESETS.map((preset, idx) => (
                  <button
                    type="button"
                    key={preset.name}
                    onClick={() => setPaletteIdx(idx)}
                    className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                      paletteIdx === idx
                        ? 'border-red-600 bg-red-50/50 dark:bg-red-950/30 text-neutral-950 dark:text-white'
                        : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: preset.accent }}
                    />
                    <span className="truncate">{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Image AI Provider
              </label>
              <select
                value={provider}
                onChange={(e) =>
                  setProvider(e.target.value as 'pollinations' | 'huggingface' | 'gemini-image')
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
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Generating Image...' : 'Generate AI Background'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Type className="w-4 h-4 text-red-600" />
                <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                  Live 1280×720 Canvas Preview
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {bgImageUrl && (
                  <button
                    onClick={() => setBgImageUrl(null)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    Clear AI Background
                  </button>
                )}
                <button
                  onClick={handleDownloadPng}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-lg hover:opacity-90"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PNG
                </button>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="mb-4 p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-700 dark:text-emerald-300">
                {notice}
              </div>
            )}

            <div className="rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-950">
              <canvas ref={canvasRef} className="w-full h-auto block" />
            </div>

            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-3">
              The Canvas Studio works even offline or without an external image API key—combine local high-contrast typography with any generated AI background and export directly as PNG.
            </p>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
