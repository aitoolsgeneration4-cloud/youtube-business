import { useEffect, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useRouter } from '../context/RouterContext';
import { AI_TOOLS } from '../data/toolsCatalog';
import { getSiteConfigDoc } from '../lib/firestoreService';
import { ToolToggleConfig } from '../types';

const CATEGORIES = [
  'All',
  'SEO & Discovery',
  'Scripts & Hooks',
  'Visuals',
  'Planning',
  'Business & Community',
] as const;

export function ToolsDirectoryPage() {
  const { navigate } = useRouter();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [disabledToolIds, setDisabledToolIds] = useState<string[]>([]);

  useEffect(() => {
    getSiteConfigDoc<ToolToggleConfig>('tools').then((res) => {
      if (res?.disabledToolIds) setDisabledToolIds(res.disabledToolIds);
    });
  }, []);

  const filtered = AI_TOOLS.filter((tool) => {
    const matchesCat = category === 'All' || tool.category === category;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      tool.name.toLowerCase().includes(q) ||
      tool.description.toLowerCase().includes(q) ||
      tool.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <SidebarLayout title="All 15 AI YouTube Tools" breadcrumb="TubeBusiness AI Studio / AI Tools">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tools..."
              className="w-full pl-9 pr-3.5 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tool) => {
            const disabled = disabledToolIds.includes(tool.id);
            return (
              <div
                key={tool.id}
                className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">
                    {tool.number} · {tool.category} · {tool.kind === 'image' ? 'Visual + Canvas' : 'Text AI'}
                  </div>
                  <h3 className="text-base font-semibold text-neutral-950 dark:text-white mb-2">
                    {tool.name}
                  </h3>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-6">
                    {tool.description}
                  </p>
                </div>
                <button
                  disabled={disabled}
                  onClick={() =>
                    navigate(tool.id === 'thumbnail-generator' ? '/thumbnails' : `/tools/${tool.slug}`)
                  }
                  className="inline-flex items-center justify-between w-full px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-950 dark:text-white hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 transition-colors disabled:opacity-40"
                >
                  <span>{disabled ? 'Disabled by Admin' : 'Open Tool'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </SidebarLayout>
  );
}
