import { useEffect, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import {
  deleteGeneration,
  deleteProject,
  listUserDownloads,
  listUserGenerations,
  listUserProjects,
  recordDownload,
} from '../lib/firestoreService';
import { DownloadRecord, GenerationRecord, ProjectRecord } from '../types';

type Tab = 'projects' | 'history' | 'downloads';

export function ProjectsHistoryPage() {
  const { firebaseUser } = useAuth();
  const [tab, setTab] = useState<Tab>('projects');
  const [search, setSearch] = useState('');
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [generations, setGenerations] = useState<GenerationRecord[]>([]);
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [p, g, d] = await Promise.all([
        listUserProjects(firebaseUser.uid),
        listUserGenerations(firebaseUser.uid),
        listUserDownloads(firebaseUser.uid),
      ]);
      setProjects(p);
      setGenerations(g);
      setDownloads(d);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [firebaseUser]);

  const downloadText = async (title: string, content: string, sourceTool: string) => {
    if (!firebaseUser) return;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    await recordDownload({
      ownerId: firebaseUser.uid,
      title,
      format: 'TXT',
      sourceTool,
    });
    const updatedDls = await listUserDownloads(firebaseUser.uid);
    setDownloads(updatedDls);
  };

  const q = search.trim().toLowerCase();

  return (
    <SidebarLayout
      title="Projects, Generation & Download History"
      breadcrumb="TubeBusiness AI Studio / Library"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg w-fit">
            {[
              { id: 'projects', label: `Saved Projects (${projects.length})` },
              { id: 'history', label: `AI History (${generations.length})` },
              { id: 'downloads', label: `Downloads (${downloads.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as Tab)}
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

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search library..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-neutral-500">Loading records...</div>
        ) : tab === 'projects' ? (
          <div className="space-y-3">
            {projects.filter((p) => !q || p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q)).length === 0 ? (
              <div className="p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-500">
                No saved projects yet. Click "Save Project" inside any AI tool to archive your drafts here.
              </div>
            ) : (
              projects
                .filter((p) => !q || p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q))
                .map((proj) => (
                  <div
                    key={proj.id}
                    className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950"
                  >
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <div className="text-xs text-neutral-500">
                          {proj.category} · {proj.status}
                        </div>
                        <h3 className="text-base font-semibold text-neutral-950 dark:text-white">
                          {proj.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => downloadText(proj.title, proj.content, proj.toolId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Export
                        </button>
                        <button
                          onClick={() => deleteProject(proj.id).then(loadAll)}
                          aria-label="Delete project"
                          className="p-1.5 text-neutral-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 whitespace-pre-wrap line-clamp-4">
                      {proj.content}
                    </p>
                  </div>
                ))
            )}
          </div>
        ) : tab === 'history' ? (
          <div className="space-y-3">
            {generations.filter((g) => !q || g.toolName.toLowerCase().includes(q) || g.promptSummary.toLowerCase().includes(q)).length === 0 ? (
              <div className="p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-500">
                No generation history yet.
              </div>
            ) : (
              generations
                .filter((g) => !q || g.toolName.toLowerCase().includes(q) || g.promptSummary.toLowerCase().includes(q))
                .map((gen) => (
                  <div
                    key={gen.id}
                    className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950"
                  >
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <div className="text-xs text-neutral-500">
                          {gen.toolName} · {gen.provider}
                        </div>
                        <div className="text-sm font-semibold text-neutral-950 dark:text-white">
                          {gen.promptSummary}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => downloadText(gen.toolName, gen.outputText, gen.toolId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </button>
                        <button
                          onClick={() => deleteGeneration(gen.id).then(loadAll)}
                          aria-label="Delete history record"
                          className="p-1.5 text-neutral-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 whitespace-pre-wrap line-clamp-4">
                      {gen.outputText}
                    </p>
                  </div>
                ))
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-x-auto">
            {downloads.length === 0 ? (
              <div className="p-8 text-sm text-neutral-500">No downloads recorded yet.</div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
                  <tr>
                    <th className="py-3 px-4 font-medium">File / Export Title</th>
                    <th className="py-3 px-4 font-medium">Format</th>
                    <th className="py-3 px-4 font-medium">Source Tool</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {downloads.map((d) => (
                    <tr key={d.id}>
                      <td className="py-3 px-4 font-medium text-neutral-950 dark:text-white">{d.title}</td>
                      <td className="py-3 px-4 font-mono">{d.format}</td>
                      <td className="py-3 px-4 text-neutral-500">{d.sourceTool}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
