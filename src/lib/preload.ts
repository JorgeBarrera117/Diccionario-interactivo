import type { AppSection } from '@/types';

const loaders: Record<Exclude<AppSection, 'dictionary'>, () => Promise<unknown>> = {
  translate: () => import('@/features/translate/TranslateView'),
  math: () => import('@/features/math/MathView'),
  physics: () => import('@/features/physics/PhysicsView'),
  chemistry: () => import('@/features/chemistry/ChemistryView'),
};

const preloaded = new Set<string>();

export function preloadSection(section: AppSection): void {
  if (section === 'dictionary' || preloaded.has(section)) return;
  preloaded.add(section);
  void loaders[section]().catch(() => {
    preloaded.delete(section);
  });
}

export function preloadSettings(): void {
  if (preloaded.has('settings')) return;
  preloaded.add('settings');
  void import('@/features/settings/SettingsView').catch(() => {
    preloaded.delete('settings');
  });
}

export function preloadCommandPalette(): void {
  if (preloaded.has('command')) return;
  preloaded.add('command');
  void import('@/components/layout/CommandPaletteDialog').catch(() => {
    preloaded.delete('command');
  });
}

/**
 * Gently warms up lightweight secondary sections when the main thread is idle
 * and the user is not on a Save-Data / 2G connection.
 */
export function scheduleIdlePreload(): () => void {
  if (typeof window === 'undefined') return () => {};
  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
    return () => {};
  }

  const run = () => {
    preloadSection('translate');
    preloadSection('physics');
  };

  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof w.requestIdleCallback === 'function') {
    const id = w.requestIdleCallback(run, { timeout: 2500 });
    return () => w.cancelIdleCallback?.(id);
  }
  const timer = globalThis.setTimeout(run, 1600);
  return () => globalThis.clearTimeout(timer);
}
