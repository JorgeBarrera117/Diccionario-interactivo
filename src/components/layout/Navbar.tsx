import { startTransition } from 'react';
import {
  BookOpen,
  Languages,
  Calculator,
  Atom,
  FlaskConical,
  Settings,
  History,
  Sun,
  Moon,
  Search,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import {
  preloadCommandPalette,
  preloadSection,
  preloadSettings,
} from '@/lib/preload';
import type { AppSection } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export interface NavItemDef {
  id: AppSection;
  label: string;
  shortLabel: string;
  subtitle: string;
  group: 'language' | 'stem';
  icon: typeof BookOpen;
}

export const NAV_ITEMS: NavItemDef[] = [
  {
    id: 'dictionary',
    label: 'Diccionario',
    shortLabel: 'Diccionario',
    subtitle: 'Definiciones, fonética, audio, sinónimos y puente al traductor',
    group: 'language',
    icon: BookOpen,
  },
  {
    id: 'translate',
    label: 'Traductor',
    shortLabel: 'Traducir',
    subtitle: 'Traducción instantánea, voz y frases favoritas',
    group: 'language',
    icon: Languages,
  },
  {
    id: 'math',
    label: 'Matemáticas',
    shortLabel: 'Mate',
    subtitle: 'Calculadora, álgebra simbólica, graficador, matrices y estadística',
    group: 'stem',
    icon: Calculator,
  },
  {
    id: 'physics',
    label: 'Física',
    shortLabel: 'Física',
    subtitle: '16 fórmulas interactivas, lector NLP, conversor y constantes',
    group: 'stem',
    icon: Atom,
  },
  {
    id: 'chemistry',
    label: 'Química',
    shortLabel: 'Química',
    subtitle: 'Masa molar, balanceador de ecuaciones, pH, disoluciones y tabla periódica',
    group: 'stem',
    icon: FlaskConical,
  },
];

const GROUP_LABELS: Record<NavItemDef['group'], string> = {
  language: 'Lenguaje',
  stem: 'Laboratorio STEM',
};

const GROUPS: NavItemDef['group'][] = ['language', 'stem'];

export function SidebarRail() {
  const activeSection = useAppStore((s) => s.activeSection);
  const setActiveSection = useAppStore((s) => s.setActiveSection);
  const setCommandOpen = useAppStore((s) => s.setCommandOpen);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const historyCount = useAppStore((s) => s.history.length);

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-[var(--rail-bg)] md:flex md:w-[92px] xl:w-64">
      {/* Brand */}
      <div className="flex h-14 items-center justify-center px-2.5 lg:h-16 xl:justify-start xl:px-5">
        <button
          type="button"
          onClick={() => startTransition(() => setActiveSection('dictionary'))}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85 cursor-pointer"
          title="SolverX"
        >
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="SolverX"
            decoding="async"
            className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-border"
          />
          <div className="hidden xl:block">
            <div className="text-base font-bold leading-none tracking-tight text-foreground">
              Solver<span className="text-primary">X</span>
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-muted-foreground">
              Laboratorio Académico
            </div>
          </div>
        </button>
      </div>

      {/* Quick Command Trigger */}
      <div className="px-2.5 pb-3 xl:px-4 xl:pb-4">
        <button
          type="button"
          onPointerEnter={preloadCommandPalette}
          onFocus={preloadCommandPalette}
          onClick={() => setCommandOpen(true)}
          title="Paleta de comandos (Ctrl+K)"
          className="flex h-9 w-full items-center justify-center rounded-[10px] border border-border bg-card text-xs text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground xl:h-10 xl:justify-between xl:px-3 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="h-4 w-4 xl:h-3.5 xl:w-3.5" />
            <span className="hidden xl:inline">Buscar o comando...</span>
          </span>
          <kbd className="hidden rounded-[6px] border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] xl:inline">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Grouped Navigation (5 core workspaces; Ajustes lives as a standalone screen) */}
      <nav aria-label="Navegación principal" className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto px-2 pb-3 xl:space-y-4 xl:px-3 xl:pb-4">
        {GROUPS.map((groupKey) => {
          const items = NAV_ITEMS.filter((i) => i.group === groupKey);
          return (
            <div key={groupKey} className="space-y-1">
              <div className="hidden px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/80 xl:block">
                {GROUP_LABELS[groupKey]}
              </div>
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onPointerEnter={() => preloadSection(item.id)}
                    onFocus={() => preloadSection(item.id)}
                    onClick={() => startTransition(() => setActiveSection(item.id))}
                    title={item.label}
                    className={cn(
                      'group relative flex w-full flex-col items-center justify-center gap-1 rounded-[10px] px-1.5 py-1.5 text-[10px] leading-tight font-medium transition-colors xl:flex-row xl:justify-between xl:px-3 xl:py-2 xl:text-[13px] cursor-pointer',
                      active
                        ? 'bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]'
                        : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                    )}
                  >
                    <span className="flex max-w-full flex-col items-center gap-1 xl:flex-row xl:gap-2.5">
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-colors',
                          active
                            ? 'text-primary-foreground'
                            : 'text-muted-foreground group-hover:text-foreground'
                        )}
                      />
                      <span className="max-w-full truncate px-0.5 xl:hidden">{item.shortLabel}</span>
                      <span className="hidden xl:inline">{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom Utility Footer: Historial · Tema · Ajustes (recency slot) */}
      <div className="border-t border-border p-2.5 xl:p-3">
        <div className="flex flex-col items-center gap-1.5 xl:flex-row">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            title="Historial reciente"
            className="flex h-9 w-full items-center justify-center rounded-[10px] border border-border bg-card text-xs font-medium text-foreground transition-colors hover:bg-muted/70 xl:flex-1 xl:justify-between xl:px-3 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <History className="h-4 w-4 text-primary xl:h-3.5 xl:w-3.5" />
              <span className="hidden xl:inline">Historial</span>
            </span>
            <span className="hidden font-mono text-[11px] text-muted-foreground xl:inline">
              {historyCount}
            </span>
          </button>

          <Button
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            className="w-full xl:w-9"
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </Button>

          <Button
            variant="outline"
            size="icon"
            onPointerEnter={preloadSettings}
            onFocus={preloadSettings}
            onClick={() => startTransition(() => setSettingsOpen(true))}
            className="w-full xl:w-9"
            aria-label="Abrir Ajustes (Ctrl+,)"
            title="Ajustes (Ctrl+,)"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}

export function Navbar() {
  const activeSection = useAppStore((s) => s.activeSection);
  const setActiveSection = useAppStore((s) => s.setActiveSection);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
  const setCommandOpen = useAppStore((s) => s.setCommandOpen);
  const historyCount = useAppStore((s) => s.history.length);

  const current = NAV_ITEMS.find((i) => i.id === activeSection) ?? NAV_ITEMS[0];
  const CurrentIcon = current.icon;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background pt-[env(safe-area-inset-top)]">
      <div className="flex h-12 items-center justify-between gap-2 px-3 sm:px-5 md:h-14 lg:px-8">
      {/* Left: Mobile brand / Tablet+ section header */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => startTransition(() => setActiveSection('dictionary'))}
          className="flex shrink-0 items-center gap-1.5 md:hidden cursor-pointer"
        >
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="SolverX"
            decoding="async"
            className="h-6 w-6 shrink-0 rounded-md"
          />
          <span className="text-[15px] font-bold tracking-tight text-foreground">
            Solver<span className="text-primary">X</span>
          </span>
        </button>

        <div className="hidden min-w-0 items-center gap-2.5 md:flex">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-border bg-card text-primary">
            <CurrentIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-foreground sm:text-[15px]">
              {current.label}
            </h1>
            <p className="hidden truncate text-[11px] text-muted-foreground lg:block">
              {current.subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Right: Sleek Compact Mobile Utilities (borderless Apple toolbar icons) */}
      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(true)}
          aria-label="Historial reciente"
          title="Historial reciente"
          className="relative h-8 w-8 md:hidden"
        >
          <History className="h-4 w-4" />
          {historyCount > 0 && (
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onPointerDown={preloadCommandPalette}
          onClick={() => setCommandOpen(true)}
          aria-label="Abrir paleta de comandos (Ctrl+K)"
          title="Paleta de comandos (Ctrl+K)"
          className="h-8 w-8 md:hidden"
        >
          <Search className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onPointerDown={preloadSettings}
          onClick={() => startTransition(() => setSettingsOpen(true))}
          aria-label="Abrir Ajustes"
          title="Ajustes"
          className="h-8 w-8 md:hidden"
        >
          <Settings className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          className="h-8 w-8 md:hidden"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-700" />
          )}
        </Button>
      </div>
      </div>
    </header>
  );
}
