import { lazy, useEffect, useState, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { Splash } from './components/layout/Splash';
import { UpdateBanner } from './components/layout/UpdateBanner';
import { useAndroidBack } from './hooks/useAndroidBack';
import { UndoProvider } from './hooks/useUndo';
import { LOCK_EVENT, isUnlocked } from './hooks/useLock';
import { useActiveLogs } from './hooks/useLogs';
import { useReminder } from './hooks/useReminder';
import { useSettings } from './hooks/useSettings';
import { useTheme } from './hooks/useTheme';
import { HomePage } from './pages/HomePage';
import { LockPage } from './pages/LockPage';
import { LogsPage } from './pages/LogsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { SettingsPage } from './pages/SettingsPage';

// Heavier screens load on demand so the first paint stays light.
const StatsPage = lazy(() => import('./pages/StatsPage').then((module) => ({ default: module.StatsPage })));
const ReviewPage = lazy(() => import('./pages/ReviewPage').then((module) => ({ default: module.ReviewPage })));
const BackupPage = lazy(() => import('./pages/BackupPage').then((module) => ({ default: module.BackupPage })));
const SearchPage = lazy(() => import('./pages/SearchPage').then((module) => ({ default: module.SearchPage })));
const LogDetailPage = lazy(() => import('./pages/LogDetailPage').then((module) => ({ default: module.LogDetailPage })));
const LogEditorPage = lazy(() => import('./pages/LogEditorPage').then((module) => ({ default: module.LogEditorPage })));

export default function App() {
  const settings = useSettings();
  const logs = useActiveLogs();
  const location = useLocation();
  const [locked, setLocked] = useState(false);

  useTheme(settings);
  useReminder(settings, logs);
  useAndroidBack();

  useEffect(() => {
    // Ask the browser to keep our IndexedDB data out of casual eviction.
    const request = navigator.storage?.persist?.();
    if (request) request.catch(() => undefined);
  }, []);

  useEffect(() => {
    setLocked(Boolean(settings?.pinHash && !isUnlocked()));
  }, [settings?.pinHash]);

  useEffect(() => {
    const onLock = () => setLocked(true);
    window.addEventListener(LOCK_EVENT, onLock);
    return () => window.removeEventListener(LOCK_EVENT, onLock);
  }, []);

  let content: ReactNode;

  if (!settings) {
    content = <Splash />;
  } else if (!settings.onboarded && location.pathname !== '/onboarding') {
    content = <Navigate to="/onboarding" replace />;
  } else if (settings.onboarded && location.pathname === '/onboarding') {
    content = <Navigate to="/" replace />;
  } else if (settings.onboarded && locked && settings.pinHash) {
    content = <LockPage settings={settings} onUnlock={() => setLocked(false)} />;
  } else {
    content = (
      <ErrorBoundary>
        <UndoProvider>
          <Routes>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="logs" element={<LogsPage />} />
              <Route path="logs/new" element={<LogEditorPage />} />
              <Route path="logs/:logId" element={<LogDetailPage />} />
              <Route path="logs/:logId/edit" element={<LogEditorPage />} />
              <Route path="stats" element={<StatsPage />} />
              <Route path="review" element={<ReviewPage />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="backup" element={<BackupPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </UndoProvider>
      </ErrorBoundary>
    );
  }

  return (
    <>
      {content}
      <UpdateBanner />
    </>
  );
}
