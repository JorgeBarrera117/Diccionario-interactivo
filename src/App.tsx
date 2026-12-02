import { useEffect, lazy, Suspense } from 'react';
import { Toaster } from 'sonner';
import { Loader2 } from 'lucide-react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useAppStore } from '@/store/useAppStore';
import { scheduleIdlePreload } from '@/lib/preload';
import { Navbar, SidebarRail } from '@/components/layout/Navbar';
import { MobileNav } from '@/components/layout/MobileNav';
import { SidebarDrawer } from '@/components/layout/SidebarDrawer';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { DictionaryView } from '@/features/dictionary/DictionaryView';

const TranslateView = lazy(() =>
  import('@/features/translate/TranslateView').then((m) => ({
    default: m.TranslateView,
  }))
);
const MathView = lazy(() =>
  import('@/features/math/MathView').then((m) => ({ default: m.MathView }))
);
const PhysicsView = lazy(() =>
  import('@/features/physics/PhysicsView').then((m) => ({
    default: m.PhysicsView,
  }))
);
const ChemistryView = lazy(() =>
  import('@/features/chemistry/ChemistryView').then((m) => ({
    default: m.ChemistryView,
  }))
);
const SettingsView = lazy(() =>
  import('@/features/settings/SettingsView').then((m) => ({
    default: m.SettingsView,
  }))
);

function SectionFallback() {
  return (
    <div className="flex items-center justify-center py-20 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
    </div>
  );
}

export function App() {
  const activeSection = useAppStore((s) => s.activeSection);
  const settingsOpen = useAppStore((s) => s.settingsOpen);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const theme = useAppStore((s) => s.theme);
  // Subscribe only to primitive root-level settings (avoids full App re-renders on unrelated setting changes)
  const accent = useAppStore((s) => s.settings.accent);
  const fontScale = useAppStore((s) => s.settings.fontScale);
  const reduceMotion = useAppStore((s) => s.settings.reduceMotion);
  const themeMode = useAppStore((s) => s.settings.themeMode);
  const updateSettings = useAppStore((s) => s.updateSettings);

  useEffect(() => {
    const isDark = theme === 'dark';
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.setAttribute('data-accent', accent);
    root.setAttribute('data-font-scale', fontScale);
    root.setAttribute('data-reduce-motion', String(Boolean(reduceMotion)));

    // Sync mobile PWA status bar theme-color & native Android status/nav bar appearance
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#141416' : '#f5f5f7');
    }
    (
      window as Window & {
        SolverXNative?: { setTheme?: (dark: boolean) => void };
      }
    ).SolverXNative?.setTheme?.(isDark);
  }, [theme, accent, fontScale, reduceMotion]);

  useEffect(() => {
    if (themeMode !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => updateSettings({ themeMode: 'system' });
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [themeMode, updateSettings]);

  // Pre-warm lightweight secondary tabs when browser is idle (skipped on 2G / Save-Data)
  useEffect(() => scheduleIdlePreload(), []);

  // Native Android hardware/gesture Back button support
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let listener: { remove: () => Promise<void> } | null = null;
    void CapacitorApp.addListener('backButton', () => {
      const state = useAppStore.getState();
      if (state.commandOpen) {
        state.setCommandOpen(false);
        return;
      }
      if (state.sidebarOpen) {
        state.setSidebarOpen(false);
        return;
      }
      if (state.settingsOpen) {
        const evt = new CustomEvent('solverx-settings-back', { cancelable: true });
        const notHandled = window.dispatchEvent(evt);
        if (notHandled) state.setSettingsOpen(false);
        return;
      }
      void CapacitorApp.minimizeApp();
    }).then((handle) => {
      listener = handle;
    });
    return () => {
      void listener?.remove();
    };
  }, []);

  // Global macOS/PC shortcut: Cmd+, / Ctrl+, toggles standalone Settings; Esc closes it
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        setSettingsOpen(!useAppStore.getState().settingsOpen);
      } else if (
        e.key === 'Escape' &&
        useAppStore.getState().settingsOpen &&
        !useAppStore.getState().commandOpen
      ) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setSettingsOpen]);

  if (settingsOpen) {
    return (
      <div className="min-h-screen overflow-x-clip bg-background text-foreground">
        <Suspense fallback={<SectionFallback />}>
          <SettingsView />
        </Suspense>
        <CommandPalette />
        <Toaster position="bottom-right" theme={theme} richColors closeButton />
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <SidebarRail />

      <div className="flex min-h-screen flex-col md:pl-[92px] xl:pl-64">
        <Navbar />
        <OfflineBanner />

        <main className="mx-auto w-full max-w-6xl flex-1 px-3 pt-2.5 pb-20 sm:px-5 sm:pt-5 md:pb-10 lg:px-8 2xl:max-w-7xl">
          <Suspense fallback={<SectionFallback />}>
            {activeSection === 'dictionary' && <DictionaryView />}
            {activeSection === 'translate' && <TranslateView />}
            {activeSection === 'math' && <MathView />}
            {activeSection === 'physics' && <PhysicsView />}
            {activeSection === 'chemistry' && <ChemistryView />}
          </Suspense>
        </main>
      </div>

      <MobileNav />
      <SidebarDrawer />
      <CommandPalette />
      <Toaster position="bottom-right" theme={theme} richColors closeButton />
    </div>
  );
}

export default App;
