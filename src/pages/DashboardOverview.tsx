import { useEffect, useState } from 'react';
import { ArrowRight, Building2, ChevronRight } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { AI_TOOLS } from '../data/toolsCatalog';
import {
  listChannelItems,
  listUserDownloads,
  listUserGenerations,
  listUserProjects,
} from '../lib/firestoreService';
import { ChannelItem, GenerationRecord, ProjectRecord } from '../types';

export function DashboardOverview() {
  const { firebaseUser, profile } = useAuth();
  const { navigate } = useRouter();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [generations, setGenerations] = useState<GenerationRecord[]>([]);
  const [channelItems, setChannelItems] = useState<ChannelItem[]>([]);
  const [downloadCount, setDownloadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;
    Promise.all([
      listUserProjects(firebaseUser.uid),
      listUserGenerations(firebaseUser.uid),
      listChannelItems(firebaseUser.uid),
      listUserDownloads(firebaseUser.uid),
    ])
      .then(([proj, gens, ch, dls]) => {
        if (!active) return;
        setProjects(proj);
        setGenerations(gens);
        setChannelItems(ch);
        setDownloadCount(dls.length);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const hasBusinessProfile = Boolean(profile?.businessName && profile?.businessCategory);

  return (
    <SidebarLayout title="Workspace Overview" breadcrumb="TubeBusiness AI Studio / Overview">
      <div className="space-y-8">
        {/* Business Profile Setup Prompt if incomplete */}
        {!hasBusinessProfile && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Building2 className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  Complete your Business & Channel Profile
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-0.5">
                  Save your niche, audience, products, language, and brand colors so every AI tool generates tailored output automatically.
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate('/business-profile')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
            >
              Set Up Profile
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">AI Generations</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-neutral-950 dark:text-white mt-1">
              {profile?.generationsUsed ?? generations.length}
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Plan: {(profile?.plan || 'free').toUpperCase()}
            </div>
          </div>
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Saved Projects</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-neutral-950 dark:text-white mt-1">
              {loading ? '—' : projects.length}
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Scripts, SEO & briefs
            </div>
          </div>
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Channel Pipeline</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-neutral-950 dark:text-white mt-1">
              {loading ? '—' : channelItems.length}
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Planned & published videos
            </div>
          </div>
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Downloads</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-neutral-950 dark:text-white mt-1">
              {loading ? '—' : downloadCount}
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Exported files & PNGs
            </div>
          </div>
        </div>

        {/* All 15 AI Tools Quick Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-neutral-950 dark:text-white">
              AI YouTube Tools
            </h2>
            <button
              onClick={() => navigate('/tools')}
              className="text-xs font-medium text-red-600 hover:text-red-700 whitespace-nowrap"
            >
              View Directory →
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {AI_TOOLS.map((tool) => (
              <button
                key={tool.id}
                onClick={() =>
                  navigate(tool.id === 'thumbnail-generator' ? '/thumbnails' : `/tools/${tool.slug}`)
                }
                className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 bg-white dark:bg-neutral-950 text-left transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">
                    {tool.number} · {tool.category}
                  </div>
                  <div className="text-sm font-semibold text-neutral-950 dark:text-white truncate mt-0.5">
                    {tool.name}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
              </button>
            ))}
          </div>
        </section>

        {/* Recent Activity Split */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-neutral-950 dark:text-white">
                Recent Generations
              </h3>
              <button
                onClick={() => navigate('/library')}
                className="text-xs text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
              >
                All History
              </button>
            </div>
            {loading ? (
              <div className="text-sm text-neutral-500">Loading history...</div>
            ) : generations.length === 0 ? (
              <div className="text-sm text-neutral-500 dark:text-neutral-400 py-4">
                No AI outputs generated yet. Launch any tool above to create your first title, script, or thumbnail.
              </div>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {generations.slice(0, 5).map((g) => (
                  <div key={g.id} className="py-3">
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {g.toolName} · {g.provider}
                    </div>
                    <div className="text-sm font-medium text-neutral-950 dark:text-white truncate mt-0.5">
                      {g.promptSummary}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-neutral-950 dark:text-white">
                Channel Planner Queue
              </h3>
              <button
                onClick={() => navigate('/channel')}
                className="text-xs text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
              >
                Manage Channel
              </button>
            </div>
            {loading ? (
              <div className="text-sm text-neutral-500">Loading channel items...</div>
            ) : channelItems.length === 0 ? (
              <div className="text-sm text-neutral-500 dark:text-neutral-400 py-4">
                Your video planner is empty. Add planned videos in Channel Manager or send outputs from any AI tool.
              </div>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {channelItems.slice(0, 5).map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-neutral-950 dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {item.status} · {item.visibility}
                        {item.scheduledDate ? ` · ${item.scheduledDate}` : ''}
                      </div>
                    </div>
                    <div className="font-mono text-xs tabular-nums text-neutral-600 dark:text-neutral-300 shrink-0">
                      {item.views.toLocaleString()} views
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
