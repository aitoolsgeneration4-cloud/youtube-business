import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { ThemeProvider } from './context/ThemeContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardOverview } from './pages/DashboardOverview';
import { BusinessProfilePage } from './pages/BusinessProfilePage';
import { ToolsDirectoryPage } from './pages/ToolsDirectoryPage';
import { AIToolWorkspacePage } from './pages/AIToolWorkspacePage';
import { ThumbnailStudioPage } from './pages/ThumbnailStudioPage';
import { BusinessPromoPage } from './pages/BusinessPromoPage';
import { ChannelManagerPage } from './pages/ChannelManagerPage';
import { PublishYouTubePage } from './pages/PublishYouTubePage';
import { ProjectsHistoryPage } from './pages/ProjectsHistoryPage';
import { PricingPage } from './pages/PricingPage';
import { AccountProfilePage } from './pages/AccountProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function AppRoutes() {
  const { path } = useRouter();
  const { authReady, firebaseUser, needsEmailVerification } = useAuth();

  if (path === '/' || path === '') {
    return <LandingPage />;
  }

  if (path === '/auth') {
    return <AuthPage />;
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-neutral-950 text-sm text-neutral-500">
        Loading TubeBusiness AI Studio...
      </div>
    );
  }

  if (!firebaseUser || needsEmailVerification) {
    return <AuthPage />;
  }

  if (path === '/dashboard') return <DashboardOverview />;
  if (path === '/business-profile') return <BusinessProfilePage />;
  if (path === '/tools') return <ToolsDirectoryPage />;
  if (path.startsWith('/tools/')) {
    const slug = path.replace('/tools/', '').split('/')[0];
    return <AIToolWorkspacePage toolSlug={slug} />;
  }
  if (path === '/thumbnails') return <ThumbnailStudioPage />;
  if (path === '/business-promo') return <BusinessPromoPage />;
  if (path === '/channel') return <ChannelManagerPage />;
  if (path === '/publish') return <PublishYouTubePage />;
  if (path === '/library') return <ProjectsHistoryPage />;
  if (path === '/pricing') return <PricingPage />;
  if (path === '/account') return <AccountProfilePage />;
  if (path === '/admin') return <AdminDashboardPage />;

  return <DashboardOverview />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <RouterProvider>
            <AppRoutes />
          </RouterProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
