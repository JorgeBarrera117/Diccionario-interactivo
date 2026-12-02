import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Search, Delete, Check, Grid3X3, LayoutGrid, Filter, ChevronDown } from 'lucide-react';
import {
  ELEMENTS_118,
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  type ChemicalElement,
  type ElementCategory,
} from './elements118';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KatexMath } from '@/components/ui/katex-math';
import { ActionMenu, ActionMenuItem } from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

const ALL_CATEGORIES: ElementCategory[] = [
  'nonmetal',
  'alkali',
  'alkaline-earth',
  'halogen',
  'noble-gas',
  'metalloid',
  'post-transition',
  'transition',
  'lanthanide',
  'actinide',
];

type PickerViewMode = 'grouped' | 'table';

interface PeriodicTablePickerProps {
  open: boolean;
  onClose: () => void;
  currentLatex: string;
  mode: 'formula' | 'reaction';
  onAppendLatex: (latexChunk: string) => void;
  onBackspace: () => void;
}

const QUICK_SUBS: Array<{ label: string; tex: string; chunk: string }> = [
  { label: 'Subíndice 2', tex: '_{2}', chunk: '_{2}' },
  { label: 'Subíndice 3', tex: '_{3}', chunk: '_{3}' },
  { label: 'Subíndice 4', tex: '_{4}', chunk: '_{4}' },
  { label: 'Subíndice 6', tex: '_{6}', chunk: '_{6}' },
  { label: 'Abrir paréntesis', tex: '(', chunk: '(' },
  { label: 'Cerrar paréntesis', tex: ')', chunk: ')' },
  { label: 'Hidrato', tex: '\\cdot', chunk: '\\cdot ' },
];

const REACTION_EXTRAS: Array<{ label: string; tex: string; chunk: string }> = [
  { label: 'Más', tex: '+', chunk: ' + ' },
  { label: 'Flecha de reacción', tex: '\\rightarrow', chunk: ' \\rightarrow ' },
];

export function PeriodicTablePicker({
  open,
  onClose,
  currentLatex,
  mode,
  onAppendLatex,
  onBackspace,
}: PeriodicTablePickerProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ElementCategory | 'all'>('all');
  const [viewMode, setViewMode] = useState<PickerViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'grouped' : 'table'
  );
  const [hovered, setHovered] = useState<ChemicalElement>(ELEMENTS_118[5]); // Carbono
  const [instantInsert, setInstantInsert] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setViewMode('grouped');
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const filteredElements = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ELEMENTS_118.filter((el) => {
      const catOk = activeCategory === 'all' || el.category === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        el.symbol.toLowerCase().includes(q) ||
        el.name.toLowerCase().includes(q) ||
        String(el.z) === q
      );
    });
  }, [query, activeCategory]);

  const matchedZ = useMemo(
    () => new Set(filteredElements.map((e) => e.z)),
    [filteredElements]
  );

  const groupedByCategory = useMemo(() => {
    const cats =
      activeCategory === 'all' ? ALL_CATEGORIES : [activeCategory];
    return cats
      .map((cat) => ({
        category: cat,
        label: CATEGORY_LABELS[cat],
        elements: filteredElements.filter((el) => el.category === cat),
      }))
      .filter((g) => g.elements.length > 0);
  }, [filteredElements, activeCategory]);

  if (!open) return null;

  const isFiltering = query.trim().length > 0 || activeCategory !== 'all';

  const handleElementClick = (el: ChemicalElement) => {
    setHovered(el);
    if (instantInsert) {
      onAppendLatex(`\\mathrm{${el.symbol}}`);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-label="Selector rápido de Tabla Periódica"
        className="relative z-10 flex max-h-[90dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-[22px] border border-border bg-card shadow-[var(--apple-shadow-modal)] sm:rounded-[18px]"
      >
        <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
          <span className="h-1 w-9 rounded-full bg-muted-foreground/35" />
        </div>
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex items-center gap-2">
            <Grid3X3 className="h-4 w-4 text-primary" />
            <h2 className="text-xs font-semibold text-foreground sm:text-sm">
              Tabla Periódica (118)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* View Mode Toggle: Apple Segmented Control (matching PeriodicTable) */}
            <div className="inline-flex rounded-[10px] bg-muted/85 p-0.5 text-[11px] dark:bg-[#141416]">
              <button
                type="button"
                onClick={() => setViewMode('grouped')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                  viewMode === 'grouped'
                    ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <LayoutGrid className="h-3 w-3" />
                <span>Clasificación</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                  viewMode === 'table'
                    ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Grid3X3 className="h-3 w-3" />
                <span>Tabla 18 col.</span>
              </button>
            </div>

            {/* Apple iOS Switch (works on both mobile and desktop) */}
            <div className="inline-flex items-center gap-2 rounded-[10px] border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground">
              <span className="hidden sm:inline">Auto-insertar</span>
              <span className="sm:hidden">Auto</span>
              <button
                type="button"
                role="switch"
                aria-checked={instantInsert}
                aria-label="Insertar elemento con un clic"
                onClick={() => setInstantInsert((v) => !v)}
                className={cn(
                  'relative inline-flex h-[20px] w-[34px] shrink-0 items-center rounded-full transition-colors cursor-pointer',
                  instantInsert
                    ? 'bg-[#34c759] dark:bg-[#30d158]'
                    : 'bg-[#d1d1d6] dark:bg-[#3a3a3c]'
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block h-[16px] w-[16px] rounded-full bg-white shadow-xs transition-transform',
                    instantInsert ? 'translate-x-[16px]' : 'translate-x-[2px]'
                  )}
                />
              </button>
            </div>

            <Button size="sm" onClick={onClose} className="h-9 px-3">
              <Check className="h-3.5 w-3.5" />
              Listo
            </Button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar tabla periódica"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-border/70 hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Formula Strip + Quick Subscripts + Active Element Info */}
        <div className="grid gap-2.5 border-b border-border bg-background/70 px-3 py-2.5 sm:px-4 sm:py-3 lg:grid-cols-12">
          <div className="flex flex-col gap-2 lg:col-span-7">
            <div className="flex items-center justify-between gap-2 rounded-[12px] border border-border bg-card px-3 py-2">
              <div className="min-w-0 flex-1 overflow-x-auto">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {mode === 'reaction' ? 'Reacción actual' : 'Fórmula actual'}
                </div>
                <div className="min-h-6 py-0.5 text-sm font-semibold text-foreground sm:text-base">
                  {currentLatex.trim() ? (
                    <KatexMath tex={currentLatex} />
                  ) : (
                    <span className="text-xs font-normal text-muted-foreground">
                      Toca cualquier elemento para insertarlo...
                    </span>
                  )}
                </div>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={onBackspace}
                title="Quitar último elemento"
                aria-label="Quitar último elemento"
                className="h-9 w-9 shrink-0"
              >
                <Delete className="h-4 w-4 text-[#ff3b30] dark:text-[#ff453a]" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                ...QUICK_SUBS,
                ...(mode === 'reaction' ? REACTION_EXTRAS : []),
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  title={b.label}
                  onClick={() => onAppendLatex(b.chunk)}
                  className="flex h-9 min-w-9 items-center justify-center rounded-[10px] border border-border bg-card px-2.5 text-xs text-foreground transition-colors hover:bg-muted active:scale-95 cursor-pointer"
                >
                  <KatexMath
                    tex={b.tex.startsWith('_') ? `\\mathrm{X}${b.tex}` : b.tex}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Active Element Summary */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2 lg:col-span-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border font-mono',
                  CATEGORY_STYLES[hovered.category]
                )}
              >
                <span className="text-[10px] leading-none opacity-80">
                  {hovered.z}
                </span>
                <span className="text-base font-bold leading-tight">
                  {hovered.symbol}
                </span>
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-foreground">
                  {hovered.name}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  {CATEGORY_LABELS[hovered.category]} · {hovered.phase}
                </div>
                <div className="text-xs text-primary">
                  <KatexMath tex={`M = ${hovered.mass}\\,\\text{g/mol}`} />
                </div>
              </div>
            </div>

            {!instantInsert && (
              <Button
                size="sm"
                onClick={() => onAppendLatex(`\\mathrm{${hovered.symbol}}`)}
              >
                Insertar {hovered.symbol}
              </Button>
            )}
          </div>
        </div>

        {/* Search + Mobile Compact Picker / Desktop Chips + Content */}
        <div className="flex-1 space-y-3 overflow-y-auto p-3 sm:p-4">
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar elemento (ej: Fe, Hierro, 26)..."
                className="h-9 pl-9 pr-8 text-xs"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Mobile Compact Family Picker (matching PeriodicTable) */}
            <div className="md:hidden">
              <ActionMenu
                align="left"
                widthClass="w-60"
                className="w-full"
                triggerLabel="Filtrar por familia química"
                trigger={
                  <span className="flex h-9 w-full items-center justify-between gap-2 rounded-[10px] border border-border bg-card px-3 text-xs font-medium text-foreground">
                    <span className="flex items-center gap-1.5 truncate">
                      <Filter className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>
                        Familia:{' '}
                        <strong className="font-semibold">
                          {activeCategory === 'all'
                            ? 'Todos (118)'
                            : CATEGORY_LABELS[activeCategory]}
                        </strong>
                      </span>
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </span>
                }
              >
                {(close) => (
                  <div className="max-h-64 space-y-0.5 overflow-y-auto">
                    <ActionMenuItem
                      label="Todos (118)"
                      active={activeCategory === 'all'}
                      onClick={() => {
                        setActiveCategory('all');
                        close();
                      }}
                    />
                    {ALL_CATEGORIES.map((cat) => (
                      <ActionMenuItem
                        key={cat}
                        label={CATEGORY_LABELS[cat]}
                        active={activeCategory === cat}
                        onClick={() => {
                          setActiveCategory(cat);
                          close();
                        }}
                      />
                    ))}
                  </div>
                )}
              </ActionMenu>
            </div>

            {/* Desktop/Tablet Quick Family Chips */}
            <div className="hidden flex-wrap items-center gap-1.5 md:flex">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer',
                  activeCategory === 'all'
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                Todos (118)
              </button>
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setActiveCategory((prev) => (prev === cat ? 'all' : cat))
                  }
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all cursor-pointer',
                    activeCategory === cat
                      ? cn(CATEGORY_STYLES[cat], 'ring-1 ring-current')
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>

          {/* VIEW 1: Grouped by Classification (Mobile-first & super clean!) */}
          {viewMode === 'grouped' && (
            <div className="space-y-4">
              {groupedByCategory.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                  No se encontraron elementos con esa búsqueda.
                </p>
              ) : (
                groupedByCategory.map((group) => (
                  <section key={group.category} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          CATEGORY_STYLES[group.category]
                        )}
                      >
                        {group.label}
                        <span className="opacity-75">({group.elements.length})</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                      {group.elements.map((el) => {
                        const isSelected = hovered.z === el.z;
                        return (
                          <button
                            key={el.z}
                            type="button"
                            onMouseEnter={() => setHovered(el)}
                            onClick={() => handleElementClick(el)}
                            className={cn(
                              'flex flex-col items-start justify-between rounded-xl border p-2 text-left transition-all active:scale-95 cursor-pointer',
                              CATEGORY_STYLES[el.category],
                              isSelected && 'ring-2 ring-primary'
                            )}
                          >
                            <div className="flex w-full items-baseline justify-between">
                              <span className="font-mono text-[10px] opacity-75">
                                {el.z}
                              </span>
                              <span className="font-mono text-[9px] opacity-75">
                                {el.mass}
                              </span>
                            </div>
                            <div className="text-lg font-bold leading-tight">
                              {el.symbol}
                            </div>
                            <div className="w-full truncate text-[10px] font-medium opacity-90">
                              {el.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))
              )}
            </div>
          )}

          {/* VIEW 2: Classic 18-Column Periodic Table */}
          {viewMode === 'table' && (
            <div className="overflow-x-auto pb-1">
              <div
                className="grid min-w-[740px] gap-1"
                style={{
                  gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
                  gridTemplateRows: 'repeat(10, auto)',
                }}
              >
                <div
                  style={{ gridRow: 6, gridColumn: 3 }}
                  className="flex items-center justify-center rounded-md border border-dashed border-violet-500/40 bg-violet-500/5 font-mono text-[9px] text-violet-600 dark:text-violet-300"
                >
                  57-71
                </div>
                <div
                  style={{ gridRow: 7, gridColumn: 3 }}
                  className="flex items-center justify-center rounded-md border border-dashed border-fuchsia-500/40 bg-fuchsia-500/5 font-mono text-[9px] text-fuchsia-600 dark:text-fuchsia-300"
                >
                  89-103
                </div>
                <div style={{ gridRow: 8, gridColumn: '1 / span 18' }} className="h-1.5" />
                <div
                  style={{ gridRow: 9, gridColumn: '1 / span 3' }}
                  className="flex items-center justify-end pr-2 text-[10px] font-medium text-muted-foreground"
                >
                  Lantánidos
                </div>
                <div
                  style={{ gridRow: 10, gridColumn: '1 / span 3' }}
                  className="flex items-center justify-end pr-2 text-[10px] font-medium text-muted-foreground"
                >
                  Actínidos
                </div>

                {ELEMENTS_118.map((el) => {
                  const isSelected = hovered.z === el.z;
                  const isMatch = matchedZ.has(el.z);
                  return (
                    <button
                      key={el.z}
                      type="button"
                      style={{ gridRow: el.row, gridColumn: el.col }}
                      onMouseEnter={() => setHovered(el)}
                      onClick={() => handleElementClick(el)}
                      title={`${el.z} ${el.name} (${el.mass} g/mol)`}
                      className={cn(
                        'flex aspect-square flex-col items-center justify-center rounded-md border p-0.5 text-center transition-all active:scale-90 cursor-pointer',
                        CATEGORY_STYLES[el.category],
                        isSelected && 'scale-105 ring-2 ring-primary z-10',
                        isFiltering && !isMatch && 'opacity-20'
                      )}
                    >
                      <span className="font-mono text-[9px] leading-none opacity-80">
                        {el.z}
                      </span>
                      <span className="text-xs font-bold leading-tight">
                        {el.symbol}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
