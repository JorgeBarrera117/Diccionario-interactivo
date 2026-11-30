import { useEffect, lazy, Suspense } from 'react';
import { Toaster } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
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
const FavoritesView = lazy(() =>
  import('@/features/favorites/FavoritesView').then((m) => ({
    default: m.FavoritesView,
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
  const theme = useAppStore((s) => s.theme);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-accent', settings.accent);
    root.setAttribute('data-font-scale', settings.fontScale);
  }, [theme, settings.accent, settings.fontScale]);

  useEffect(() => {
    if (settings.themeMode !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => updateSettings({ themeMode: 'system' });
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [settings.themeMode, updateSettings]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <SidebarRail />

      <div className="flex min-h-screen flex-col md:pl-[92px] xl:pl-64 transition-[padding] duration-200">
        <Navbar />
        <OfflineBanner />

        <main className="mx-auto w-full max-w-6xl flex-1 px-3 pt-4 pb-24 sm:px-5 sm:pt-6 md:pb-10 lg:px-8 2xl:max-w-7xl">
          <Suspense fallback={<SectionFallback />}>
            {activeSection === 'dictionary' && <DictionaryView />}
            {activeSection === 'translate' && <TranslateView />}
            {activeSection === 'favorites' && <FavoritesView />}
            {activeSection === 'math' && <MathView />}
            {activeSection === 'physics' && <PhysicsView />}
            {activeSection === 'chemistry' && <ChemistryView />}
            {activeSection === 'settings' && <SettingsView />}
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
