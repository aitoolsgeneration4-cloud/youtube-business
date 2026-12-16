import React, { useEffect, useState } from 'react';
import { Calendar, Plus, Trash2, Tv, ExternalLink, AlertCircle } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import {
  createChannelItem,
  deleteChannelItem,
  listChannelItems,
  updateBusinessProfile,
  updateChannelItem,
} from '../lib/firestoreService';
import {
  fetchYouTubeAuthUrl,
  fetchYouTubeChannelInfo,
  fetchYouTubeStatus,
} from '../lib/apiClient';
import { ChannelItem } from '../types';

type Tab = 'planner' | 'calendar' | 'performance' | 'thumbnails';

export function ChannelManagerPage() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const [items, setItems] = useState<ChannelItem[]>([]);
  const [tab, setTab] = useState<Tab>('planner');
  const [loading, setLoading] = useState(true);

  // YouTube OAuth state
  const [ytConfigured, setYtConfigured] = useState(false);
  const [ytRedirectUri, setYtRedirectUri] = useState('');
  const [ytError, setYtError] = useState<string | null>(null);
  const [ytChannelStats, setYtChannelStats] = useState<{
    title: string;
    subscribers?: string;
    views?: string;
    videos?: string;
  } | null>(null);

  // New item form
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTags, setNewTags] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newStatus, setNewStatus] = useState<ChannelItem['status']>('idea');

  const loadItems = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const res = await listChannelItems(firebaseUser.uid);
      setItems(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    fetchYouTubeStatus().then((st) => {
      setYtConfigured(st.configured);
      setYtRedirectUri(st.redirectUri);
    });

    // Check if returning from YouTube OAuth callback with fragment token
    if (window.location.hash.includes('yt_token=')) {
      const token = decodeURIComponent(window.location.hash.split('yt_token=')[1] || '');
      if (token) {
        sessionStorage.setItem('yt_oauth_token', token);
        window.history.replaceState({}, '', '/channel');
        fetchYouTubeChannelInfo(token)
          .then(async (data) => {
            const ch = data?.items?.[0];
            if (ch && firebaseUser) {
              setYtChannelStats({
                title: ch.snippet?.title,
                subscribers: ch.statistics?.subscriberCount,
                views: ch.statistics?.viewCount,
                videos: ch.statistics?.videoCount,
              });
              await updateBusinessProfile(firebaseUser.uid, {
                youtubeChannelTitle: ch.snippet?.title || '',
                youtubeChannelId: ch.id || '',
              });
              await refreshProfile();
            }
          })
          .catch((err) => setYtError(err instanceof Error ? err.message : 'Unable to fetch channel.'));
      }
    }
  }, [firebaseUser]);

  const handleConnectYouTube = async () => {
    setYtError(null);
    try {
      const { url } = await fetchYouTubeAuthUrl();
      window.location.assign(url);
    } catch (err) {
      setYtError(err instanceof Error ? err.message : 'YouTube OAuth not configured.');
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !newTitle.trim()) return;
    await createChannelItem({
      ownerId: firebaseUser.uid,
      title: newTitle.trim(),
      description: newDesc.trim(),
      tags: newTags.trim(),
      scheduledDate: newDate,
      status: newStatus,
      visibility: 'private',
    });
    setNewTitle('');
    setNewDesc('');
    setNewTags('');
    setNewDate('');
    await loadItems();
  };

  const handleStatusChange = async (id: string, status: ChannelItem['status']) => {
    await updateChannelItem(id, { status });
    await loadItems();
  };

  const handleMetricsUpdate = async (id: string, views: number, ctr: number, watchTimeHours: number) => {
    await updateChannelItem(id, { views, ctr, watchTimeHours });
    await loadItems();
  };

  const totalViews = items.reduce((sum, i) => sum + (i.views || 0), 0);
  const publishedCount = items.filter((i) => i.status === 'published').length;

  return (
    <SidebarLayout
      title="YouTube Channel Manager"
      breadcrumb="TubeBusiness AI Studio / Channel Management"
    >
      <div className="space-y-6">
        {/* Official OAuth Connection Card */}
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Tv className="w-4 h-4 text-red-600" />
              <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                {profile?.youtubeChannelTitle
                  ? `Connected Channel: ${profile.youtubeChannelTitle}`
                  : 'Connect Your YouTube Channel (Official OAuth)'}
              </h2>
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-2xl">
              {ytConfigured
                ? 'YouTube Data API OAuth is configured. Connect via official Google OAuth—we never ask for or store your YouTube password.'
                : `YouTube Data API OAuth credentials (YOUTUBE_CLIENT_ID & YOUTUBE_CLIENT_SECRET) are not configured on the server yet. Set them in environment secrets with redirect URI ${ytRedirectUri} to enable live sync, or manage your full channel pipeline below.`}
            </p>
            {ytChannelStats && (
              <div className="mt-3 text-xs font-mono text-neutral-700 dark:text-neutral-300">
                Subscribers: {ytChannelStats.subscribers || '—'} · Channel Views: {ytChannelStats.views || '—'} · Videos: {ytChannelStats.videos || '—'}
              </div>
            )}
            {ytError && (
              <div className="mt-2 text-xs text-red-600 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                {ytError}
              </div>
            )}
          </div>

          <button
            onClick={handleConnectYouTube}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {profile?.youtubeChannelTitle ? 'Reconnect OAuth' : 'Connect via Google OAuth'}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg w-fit">
          {[
            { id: 'planner', label: 'Content Planner & SEO' },
            { id: 'calendar', label: 'Content Calendar' },
            { id: 'performance', label: 'Published & Performance' },
            { id: 'thumbnails', label: 'Thumbnail Library' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Add Video Item Form */}
        {tab === 'planner' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddItem}
              className="lg:col-span-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5 space-y-3 h-fit"
            >
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                Add Video to Pipeline
              </h3>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Video title..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
              <textarea
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Description draft..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
              <input
                type="text"
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="Comma-separated tags..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
                />
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as ChannelItem['status'])}
                  className="px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
                >
                  <option value="idea">Idea</option>
                  <option value="scripted">Scripted</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="published">Published</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                Save Video Item
              </button>
            </form>

            <div className="lg:col-span-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-5">
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-white mb-4">
                Planned Videos ({items.length})
              </h3>
              {loading ? (
                <p className="text-sm text-neutral-500">Loading pipeline...</p>
              ) : items.length === 0 ? (
                <p className="text-sm text-neutral-500">No videos in your pipeline yet.</p>
              ) : (
                <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {items.map((item) => (
                    <div key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                          {item.title}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                          {item.scheduledDate ? `${item.scheduledDate} · ` : ''}
                          {item.visibility}
                          {item.tags ? ` · Tags: ${item.tags}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.id, e.target.value as ChannelItem['status'])
                          }
                          className="px-2.5 py-1 text-xs rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
                        >
                          <option value="idea">Idea</option>
                          <option value="scripted">Scripted</option>
                          <option value="scheduled">Scheduled</option>
                          <option value="published">Published</option>
                        </select>
                        <button
                          onClick={() => deleteChannelItem(item.id).then(loadItems)}
                          aria-label="Delete video item"
                          className="p-1.5 text-neutral-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'calendar' && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4 text-red-600" />
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                Scheduled & Upcoming Content Calendar
              </h3>
            </div>
            {items.filter((i) => i.scheduledDate).length === 0 ? (
              <p className="text-sm text-neutral-500">
                No dated items yet. Assign a target date in the Content Planner tab to populate your calendar.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items
                  .filter((i) => i.scheduledDate)
                  .sort((a, b) => (a.scheduledDate || '').localeCompare(b.scheduledDate || ''))
                  .map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800"
                    >
                      <div className="font-mono text-xs text-red-600 mb-1">
                        {item.scheduledDate} · {item.status.toUpperCase()}
                      </div>
                      <div className="text-sm font-semibold text-neutral-950 dark:text-white">
                        {item.title}
                      </div>
                      <p className="text-xs text-neutral-500 mt-1 line-clamp-2">
                        {item.description || 'No description drafted yet.'}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {tab === 'performance' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
                <div className="text-xs text-neutral-500">Published Videos</div>
                <div className="font-mono text-2xl font-bold tabular-nums mt-1">{publishedCount}</div>
              </div>
              <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
                <div className="text-xs text-neutral-500">Tracked Views</div>
                <div className="font-mono text-2xl font-bold tabular-nums mt-1">
                  {totalViews.toLocaleString()}
                </div>
              </div>
              <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
                <div className="text-xs text-neutral-500">Pipeline Total</div>
                <div className="font-mono text-2xl font-bold tabular-nums mt-1">{items.length}</div>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
                  <tr>
                    <th className="py-3 px-4 font-medium">Video Title</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Views</th>
                    <th className="py-3 px-4 font-medium text-right">CTR (%)</th>
                    <th className="py-3 px-4 font-medium text-right">Watch Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 px-4 font-medium text-neutral-950 dark:text-white max-w-xs truncate">
                        {item.title}
                      </td>
                      <td className="py-3 px-4 text-neutral-500">{item.status}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <input
                          type="number"
                          min={0}
                          defaultValue={item.views}
                          onBlur={(e) =>
                            handleMetricsUpdate(
                              item.id,
                              Number(e.target.value || 0),
                              item.ctr,
                              item.watchTimeHours
                            )
                          }
                          className="w-20 text-right px-2 py-1 rounded border border-neutral-200 dark:border-neutral-800 bg-transparent"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.1"
                          defaultValue={item.ctr}
                          onBlur={(e) =>
                            handleMetricsUpdate(
                              item.id,
                              item.views,
                              Number(e.target.value || 0),
                              item.watchTimeHours
                            )
                          }
                          className="w-16 text-right px-2 py-1 rounded border border-neutral-200 dark:border-neutral-800 bg-transparent"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          defaultValue={item.watchTimeHours}
                          onBlur={(e) =>
                            handleMetricsUpdate(
                              item.id,
                              item.views,
                              item.ctr,
                              Number(e.target.value || 0)
                            )
                          }
                          className="w-20 text-right px-2 py-1 rounded border border-neutral-200 dark:border-neutral-800 bg-transparent"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'thumbnails' && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6">
            <h3 className="text-sm font-semibold text-neutral-950 dark:text-white mb-2">
              Channel Thumbnail Library
            </h3>
            <p className="text-xs text-neutral-500 mb-4">
              Reference thumbnail links attached to your planned videos or design new 1280×720 PNGs in Thumbnail Studio.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => (
                <div key={item.id} className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800">
                  <div className="aspect-video rounded bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center text-xs text-neutral-500 mb-3 overflow-hidden">
                    {item.thumbnailUrl ? (
                      <img src={item.thumbnailUrl} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <span>16:9 Ready for Canvas Export</span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                    {item.title}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
