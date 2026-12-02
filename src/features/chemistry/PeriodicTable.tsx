import { memo, useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  Search,
  X,
  Grid3X3,
  LayoutGrid,
  ChevronDown,
  Filter,
} from 'lucide-react';
import {
  ELEMENTS_118,
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  type ChemicalElement,
  type ElementCategory,
} from './elements118';
import { ElementDetailModal } from './ElementDetailModal';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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

const GroupedElementTile = memo(function GroupedElementTile({
  el,
  isSelected,
  onSelect,
}: {
  el: ChemicalElement;
  isSelected: boolean;
  onSelect: (el: ChemicalElement) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(el)}
      className={cn(
        'flex flex-col items-start justify-between rounded-xl border p-2 text-left transition-transform active:scale-95 cursor-pointer',
        CATEGORY_STYLES[el.category],
        isSelected && 'ring-2 ring-primary'
      )}
    >
      <div className="flex w-full items-baseline justify-between font-mono text-[10px] opacity-75">
        <span>{el.z}</span>
        <span>{el.mass}</span>
      </div>
      <div className="text-lg font-bold leading-tight">{el.symbol}</div>
      <div className="w-full truncate text-[10px] font-medium opacity-90">
        {el.name}
      </div>
    </button>
  );
});

const TableElementCell = memo(function TableElementCell({
  el,
  isSelected,
  dimmed,
  onSelect,
}: {
  el: ChemicalElement;
  isSelected: boolean;
  dimmed: boolean;
  onSelect: (el: ChemicalElement) => void;
}) {
  return (
    <button
      type="button"
      style={{ gridRow: el.row, gridColumn: el.col }}
      onClick={() => onSelect(el)}
      title={`${el.z} · ${el.name} (${el.mass} g/mol)`}
      className={cn(
        'flex aspect-square flex-col items-center justify-center rounded-md border p-0.5 text-center transition-transform hover:z-10 hover:scale-105 cursor-pointer',
        CATEGORY_STYLES[el.category],
        isSelected && 'scale-105 ring-2 ring-primary z-10 shadow-sm',
        dimmed && 'opacity-20'
      )}
    >
      <span className="font-mono text-[9px] leading-none opacity-80">
        {el.z}
      </span>
      <span className="text-xs font-bold leading-tight">{el.symbol}</span>
    </button>
  );
});

export function PeriodicTable({ onInsertElement }: PeriodicTableProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [activeCategory, setActiveCategory] = useState<ElementCategory | 'all'>('all');
  const [viewMode, setViewMode] = useState<'grouped' | 'table'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'grouped' : 'table'
  );
  const [modalElement, setModalElement] = useState<ChemicalElement | null>(null);

  const handleSelectElement = useCallback((el: ChemicalElement) => {
    setModalElement(el);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalElement(null);
  }, []);

  const handleSelectZ = useCallback((z: number) => {
    setModalElement(ELEMENTS_118[z - 1] ?? null);
  }, []);

  const filteredElements = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return ELEMENTS_118.filter((el) => {
      const catOk = activeCategory === 'all' || el.category === activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        el.symbol.toLowerCase().includes(q) ||
        el.name.toLowerCase().includes(q) ||
        CATEGORY_LABELS[el.category].toLowerCase().includes(q) ||
        String(el.z) === q
      );
    });
  }, [deferredQuery, activeCategory]);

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

  const isFiltering = deferredQuery.trim().length > 0 || activeCategory !== 'all';

  return (
    <div className="space-y-3">
      {/* Compact Full-Width Search + View Switcher + Family Filter */}
      <Card>
        <CardContent className="space-y-2.5 p-3 sm:p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre, símbolo, familia o Z (ej: Hierro, Fe, 26)..."
                className="h-9 pl-9 pr-9 text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              {/* Mobile Compact Family Picker inline with view switcher */}
              <div className="flex-1 md:hidden">
                <ActionMenu
                  align="left"
                  widthClass="w-56"
                  className="w-full"
                  triggerLabel="Filtrar por familia química"
                  trigger={
                    <span className="flex h-8 w-full items-center justify-between gap-1.5 rounded-[9px] border border-border bg-card px-2.5 text-xs font-medium text-foreground">
                      <span className="flex items-center gap-1.5 truncate">
                        <Filter className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="truncate">
                          {activeCategory === 'all'
                            ? 'Todas las familias'
                            : CATEGORY_LABELS[activeCategory]}
                        </span>
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </span>
                  }
                >
                  {(close) => (
                    <div className="max-h-64 space-y-0.5 overflow-y-auto overscroll-contain">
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

              {/* Apple Segmented Control: View Mode */}
              <div className="inline-flex shrink-0 rounded-[9px] bg-muted/85 p-0.5 text-xs dark:bg-[#141416]">
                <button
                  type="button"
                  onClick={() => setViewMode('grouped')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1 font-medium transition-colors cursor-pointer',
                    viewMode === 'grouped'
                      ? 'bg-card text-foreground shadow-2xs dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Lista</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1 font-medium transition-colors cursor-pointer',
                    viewMode === 'table'
                      ? 'bg-card text-foreground shadow-2xs dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  <span>18 col.</span>
                </button>
              </div>
            </div>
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
                  'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer',
                  activeCategory === cat
                    ? cn(CATEGORY_STYLES[cat], 'ring-1 ring-current')
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
            <span className="ml-auto text-[11px] text-muted-foreground">
              Selecciona un elemento para ver su ficha completa
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Classification View (off-screen cards skip layout/paint via content-visibility: auto) */}
      {viewMode === 'grouped' && (
        <div className="space-y-3">
          {groupedByCategory.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                No se encontraron elementos para &ldquo;{query}&rdquo;.
              </CardContent>
            </Card>
          ) : (
            groupedByCategory.map((group) => (
              <Card key={group.category} className="cv-auto">
                <CardContent className="space-y-2.5 p-3 sm:p-4">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                      CATEGORY_STYLES[group.category]
                    )}
                  >
                    {group.label} ({group.elements.length})
                  </span>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                    {group.elements.map((el) => (
                      <GroupedElementTile
                        key={el.z}
                        el={el}
                        isSelected={modalElement?.z === el.z}
                        onSelect={handleSelectElement}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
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

              {ELEMENTS_118.map((el) => (
                <TableElementCell
                  key={el.z}
                  el={el}
                  isSelected={modalElement?.z === el.z}
                  dimmed={isFiltering && !matchedZ.has(el.z)}
                  onSelect={handleSelectElement}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Comprehensive Chemistry Student Detail Modal */}
      {modalElement && (
        <ElementDetailModal
          element={modalElement}
          onClose={handleCloseModal}
          onSelectZ={handleSelectZ}
          onInsertElement={onInsertElement}
        />
      )}
    </div>
  );
}
