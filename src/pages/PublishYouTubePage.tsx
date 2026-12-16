import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Copy, Download, UploadCloud } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import {
  fetchYouTubeAuthUrl,
  fetchYouTubeStatus,
  publishVideoToYouTube,
} from '../lib/apiClient';
import { createChannelItem, recordDownload } from '../lib/firestoreService';

export function PublishYouTubePage() {
  const { firebaseUser } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'unlisted' | 'private'>('private');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbFileName, setThumbFileName] = useState<string>('');

  const [ytConfigured, setYtConfigured] = useState(false);
  const [ytToken, setYtToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('yt_oauth_token');
    } catch {
      return null;
    }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedResult, setPublishedResult] = useState<{ videoId: string; watchUrl: string } | null>(null);
  const [manualNotice, setManualNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchYouTubeStatus().then((st) => setYtConfigured(st.configured));
  }, []);

  const handleOAuthConnect = async () => {
    setError(null);
    try {
      const { url } = await fetchYouTubeAuthUrl();
      window.location.assign(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'YouTube OAuth is not configured.');
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setError(null);
    setPublishedResult(null);
    setManualNotice(null);

    if (!ytConfigured || !ytToken) {
      setError(
        !ytConfigured
          ? 'YouTube Data API credentials (YOUTUBE_CLIENT_ID & YOUTUBE_CLIENT_SECRET) are not configured on the server. Use the Manual Upload Workflow on the right to export your metadata package and upload directly in YouTube Studio.'
          : 'Connect your YouTube channel via Google OAuth before publishing directly.'
      );
      return;
    }

    if (!videoFile) {
      setError('Please choose a video file from your device to upload.');
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('description', description.trim());
      fd.append('tags', tags.trim());
      fd.append('visibility', visibility);
      fd.append('youtubeAccessToken', ytToken);
      fd.append('video', videoFile);

      const res = await publishVideoToYouTube(fd);
      if (res.published && res.videoId && res.watchUrl) {
        setPublishedResult({ videoId: res.videoId, watchUrl: res.watchUrl });
        await createChannelItem({
          ownerId: firebaseUser.uid,
          title: title.trim(),
          description: description.trim(),
          tags: tags.trim(),
          status: 'published',
          visibility,
          youtubeVideoId: res.videoId,
        });
      } else {
        setError(res.error || 'YouTube did not confirm upload completion.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportManualPackage = async () => {
    if (!firebaseUser || !title.trim()) {
      setError('Enter at least a video title before exporting your manual upload package.');
      return;
    }
    const payload = {
      title: title.trim(),
      description: description.trim(),
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      visibility,
      selectedVideoFile: videoFile?.name || 'Not selected',
      selectedThumbnailFile: thumbFileName || 'Attach exported PNG from Thumbnail Studio',
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `youtube-upload-package-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    await createChannelItem({
      ownerId: firebaseUser.uid,
      title: title.trim(),
      description: description.trim(),
      tags: tags.trim(),
      status: 'scheduled',
      visibility,
    });
    await recordDownload({
      ownerId: firebaseUser.uid,
      title: `YouTube Upload Package: ${title.slice(0, 100)}`,
      format: 'JSON',
      sourceTool: 'publish-youtube',
    });
    setManualNotice(
      'Upload package downloaded and saved in Channel Manager as Scheduled. Open studio.youtube.com to upload your video file.'
    );
  };

  return (
    <SidebarLayout
      title="Publish to YouTube"
      breadcrumb="TubeBusiness AI Studio / Publish"
    >
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <form
            onSubmit={handlePublish}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                Video Metadata & File Upload
              </h2>
              <span className="text-xs font-mono text-neutral-500">
                {ytConfigured ? (ytToken ? 'OAuth Connected' : 'OAuth Ready') : 'Manual Mode'}
              </span>
            </div>

            {error && (
              <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {publishedResult && (
              <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Confirmed by YouTube Data API</div>
                  <div className="mt-1">
                    Video ID: <span className="font-mono">{publishedResult.videoId}</span> —{' '}
                    <a
                      href={publishedResult.watchUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                    >
                      Open on YouTube
                    </a>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Video Title (max 100 chars)
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter your final YouTube video title"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Video Description
              </label>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Paste your SEO description, timestamps, and links..."
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="youtube growth, saas marketing, video seo"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Select Video File
                </label>
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-neutral-600 dark:text-neutral-400 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-neutral-100 dark:file:bg-neutral-800 file:text-xs file:font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Select Thumbnail Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setThumbFileName(e.target.files?.[0]?.name || '')}
                  className="w-full text-xs text-neutral-600 dark:text-neutral-400 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-neutral-100 dark:file:bg-neutral-800 file:text-xs file:font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Visibility
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'public' | 'unlisted' | 'private')}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              >
                <option value="private">Private</option>
                <option value="unlisted">Unlisted</option>
                <option value="public">Public</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {ytConfigured && !ytToken && (
                <button
                  type="button"
                  onClick={handleOAuthConnect}
                  className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-neutral-300 dark:border-neutral-700"
                >
                  Connect YouTube OAuth
                </button>
              )}
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                <UploadCloud className="w-4 h-4" />
                {busy ? 'Uploading to YouTube...' : 'Publish via YouTube API'}
              </button>
            </div>
          </form>
        </div>

        {/* Manual Upload Fallback & Requirements */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 space-y-4">
            <h3 className="text-base font-semibold text-neutral-950 dark:text-white">
              Manual Upload Workflow
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              When YouTube Data API OAuth credentials are not configured on the server, use this export workflow to copy finalized metadata and upload directly in YouTube Studio without fake publish claims.
            </p>

            {manualNotice && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
                {manualNotice}
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(title)}
                disabled={!title}
                className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900 disabled:opacity-40"
              >
                <span>1. Copy Video Title</span>
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(description)}
                disabled={!description}
                className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900 disabled:opacity-40"
              >
                <span>2. Copy Video Description</span>
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(tags)}
                disabled={!tags}
                className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900 disabled:opacity-40"
              >
                <span>3. Copy Comma-Separated Tags</span>
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportManualPackage}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              Export Upload Package (.JSON) & Save
            </button>
          </div>

          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 p-5 text-xs text-neutral-600 dark:text-neutral-400 space-y-2">
            <div className="font-semibold text-neutral-950 dark:text-white">
              Direct YouTube API Connection Requirements
            </div>
            <p>
              To enable 1-click uploads from this page, configure <code className="font-mono">YOUTUBE_CLIENT_ID</code> and <code className="font-mono">YOUTUBE_CLIENT_SECRET</code> in your server environment variables and enable the YouTube Data API v3 in Google Cloud Console.
            </p>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
