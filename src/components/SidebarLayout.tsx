import React, { useState } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Building2,
  Image,
  Megaphone,
  Tv,
  UploadCloud,
  FolderKanban,
  CreditCard,
  UserCircle,
  ShieldCheck,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { AI_TOOLS } from '../data/toolsCatalog';

interface SidebarLayoutProps {
  title: string;
  breadcrumb: string;
  children: React.ReactNode;
}

export function SidebarLayout({ title, breadcrumb, children }: SidebarLayoutProps) {
  const { path, navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { profile, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navGroups = [
    {
      label: 'Workspace',
      items: [
        { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
        { label: 'Business Profile', to: '/business-profile', icon: Building2 },
        { label: 'All 15 AI Tools', to: '/tools', icon: Sparkles },
        { label: 'Thumbnail Studio', to: '/thumbnails', icon: Image },
        { label: 'Business Promotion', to: '/business-promo', icon: Megaphone },
      ],
    },
    {
      label: 'YouTube Operations',
      items: [
        { label: 'Channel Manager', to: '/channel', icon: Tv },
        { label: 'Publish to YouTube', to: '/publish', icon: UploadCloud },
        { label: 'Projects & History', to: '/library', icon: FolderKanban },
      ],
    },
    {
      label: 'Account & Billing',
      items: [
        { label: 'Plans & Pricing', to: '/pricing', icon: CreditCard },
        { label: 'Account Settings', to: '/account', icon: UserCircle },
        ...(isAdmin ? [{ label: 'Admin Console', to: '/admin', icon: ShieldCheck }] : []),
      ],
    },
  ];

  const handleNav = (to: string) => {
    navigate(to);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
        <button
          onClick={() => handleNav('/')}
          className="text-left font-display font-bold text-base tracking-tight text-neutral-950 dark:text-white whitespace-nowrap shrink-0"
        >
          TubeBusiness <span className="text-red-600">AI</span>
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {group.label}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = path === item.to || (item.to === '/tools' && path.startsWith('/tools/'));
                return (
                  <button
                    key={item.to}
                    onClick={() => handleNav(item.to)}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors text-left whitespace-nowrap ${
                      active
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-medium'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-red-500' : ''}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div>
          <div className="px-3 mb-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Quick Tool Launch
          </div>
          <div className="space-y-0.5">
            {AI_TOOLS.slice(0, 6).map((tool) => {
              const active = path === `/tools/${tool.slug}`;
              return (
                <button
                  key={tool.id}
                  onClick={() => handleNav(`/tools/${tool.slug}`)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 text-xs rounded-md transition-colors text-left ${
                    active
                      ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 font-medium'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900'
                  }`}
                >
                  <span className="truncate">{tool.number}. {tool.shortName}</span>
                  <ChevronRight className="w-3 h-3 shrink-0 opacity-50" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
        {profile && (
          <div className="text-xs">
            <div className="font-medium text-neutral-950 dark:text-white truncate">
              {profile.displayName}
            </div>
            <div className="text-neutral-500 dark:text-neutral-400 truncate">
              {profile.plan.toUpperCase()} · {profile.generationsUsed} runs
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-white dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-950 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-neutral-950 border-r border-neutral-200 dark:border-neutral-800 h-full">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-8 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {breadcrumb}
              </div>
              <h1 className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => navigate('/publish')}
              className="px-3.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
            >
              Publish Video
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {profile?.status === 'blocked' ? (
            <div className="border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 rounded-xl p-6">
              <h2 className="text-base font-semibold text-red-700 dark:text-red-400 mb-1">
                Account Suspended
              </h2>
              <p className="text-sm text-neutral-700 dark:text-neutral-300">
                Your account status is currently blocked by an administrator. Contact support to restore workspace access.
              </p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
