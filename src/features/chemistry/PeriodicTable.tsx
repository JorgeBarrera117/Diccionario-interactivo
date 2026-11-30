import { useState, useMemo } from 'react';
import { Search, Plus, X, Grid3X3, LayoutGrid, ChevronDown, Filter } from 'lucide-react';
import { toast } from 'sonner';
import {
  ELEMENTS_118,
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  type ChemicalElement,
  type ElementCategory,
} from './elements118';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { KatexMath } from '@/components/ui/katex-math';
import { ActionMenu, ActionMenuItem } from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

interface PeriodicTableProps {
  onInsertElement: (symbol: string) => void;
}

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

export function PeriodicTable({ onInsertElement }: PeriodicTableProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ElementCategory | 'all'>('all');
  const [viewMode, setViewMode] = useState<'grouped' | 'table'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'grouped' : 'table'
  );
  const [selected, setSelected] = useState<ChemicalElement>(ELEMENTS_118[5]); // Carbono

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

  const isFiltering = query.trim().length > 0 || activeCategory !== 'all';

  return (
    <div className="space-y-4">
      {/* Search + Filters + Selected Element Detail */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar por nombre, símbolo o número atómico (ej: Oro, Au, 79)..."
                  className="pl-9 pr-9"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="inline-flex shrink-0 self-start rounded-lg border border-border bg-muted/50 p-0.5 text-xs sm:self-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('grouped')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                    viewMode === 'grouped'
                      ? 'bg-card text-foreground shadow-2xs ring-1 ring-border'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Clasificación
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                    viewMode === 'table'
                      ? 'bg-card text-foreground shadow-2xs ring-1 ring-border'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  Tabla 18 col.
                </button>
              </div>
            </div>

            {/* Mobile Compact Family Picker (saves ~130px vertical space on small screens) */}
            <div className="md:hidden">
              <ActionMenu
                align="left"
                widthClass="w-60"
                className="w-full"
                triggerLabel="Filtrar por familia química"
                trigger={
                  <span className="flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground">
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
            <div className="hidden flex-wrap gap-1.5 md:flex">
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
          </CardContent>
        </Card>

        {/* Selected Element Inspector */}
        <Card className="border-primary/25">
          <CardContent className="flex h-full flex-col justify-between gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'flex h-14 w-14 flex-col items-center justify-center rounded-xl border font-mono',
                    CATEGORY_STYLES[selected.category]
                  )}
                >
                  <span className="text-[10px] leading-none opacity-80">
                    {selected.z}
                  </span>
                  <span className="text-xl font-bold leading-tight">
                    {selected.symbol}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {selected.name}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {CATEGORY_LABELS[selected.category]} · {selected.phase}
                  </p>
                  <p className="mt-0.5 text-xs text-primary">
                    <KatexMath tex={`Z = ${selected.z},\\; M = ${selected.mass}\\,\\text{g/mol}`} />
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
              <span className="truncate font-mono text-[11px] text-muted-foreground">
                e⁻: {selected.config}
              </span>
              <Button
                size="sm"
                onClick={() => {
                  onInsertElement(selected.symbol);
                  toast.success(`"${selected.symbol}" añadido a la fórmula`);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Insertar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Classification View */}
      {viewMode === 'grouped' && (
        <div className="space-y-4">
          {groupedByCategory.map((group) => (
            <Card key={group.category}>
              <CardContent className="space-y-3 p-4">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                    CATEGORY_STYLES[group.category]
                  )}
                >
                  {group.label} ({group.elements.length})
                </span>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                  {group.elements.map((el) => {
                    const isSelected = selected.z === el.z;
                    return (
                      <button
                        key={el.z}
                        type="button"
                        onClick={() => setSelected(el)}
                        className={cn(
                          'flex flex-col items-start justify-between rounded-xl border p-2 text-left transition-all active:scale-95 cursor-pointer',
                          CATEGORY_STYLES[el.category],
                          isSelected && 'ring-2 ring-primary'
                        )}
                      >
                        <div className="flex w-full items-baseline justify-between font-mono text-[10px] opacity-75">
                          <span>{el.z}</span>
                          <span>{el.mass}</span>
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
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Classic 18-Column Table View */}
      {viewMode === 'table' && (
        <Card>
          <CardContent className="overflow-x-auto p-3 sm:p-4">
            <div
              className="grid min-w-[780px] gap-1"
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
              <div style={{ gridRow: 8, gridColumn: '1 / span 18' }} className="h-2" />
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
                const isSelected = selected.z === el.z;
                const isMatch = matchedZ.has(el.z);

                return (
                  <button
                    key={el.z}
                    type="button"
                    style={{ gridRow: el.row, gridColumn: el.col }}
                    onClick={() => setSelected(el)}
                    title={`${el.z} ${el.name} (${el.mass} g/mol)`}
                    className={cn(
                      'flex aspect-square flex-col items-center justify-center rounded-md border p-0.5 text-center transition-all cursor-pointer',
                      CATEGORY_STYLES[el.category],
                      isSelected && 'scale-105 ring-2 ring-primary z-10 shadow-sm',
                      isFiltering && !isMatch && 'opacity-20'
                    )}
                  >
                    <span className="font-mono text-[8px] leading-none opacity-75">
                      {el.z}
                    </span>
                    <span className="text-xs font-bold leading-tight">
                      {el.symbol}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
