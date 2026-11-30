import { useState } from 'react';
import { Keyboard, ChevronDown } from 'lucide-react';
import { KatexMath } from '@/components/ui/katex-math';
import { cn } from '@/lib/utils';

export interface MiniKey {
  id: string;
  tex: string;
  insert: string;
  title?: string;
}

export const SCIENTIFIC_NUM_KEYS: MiniKey[] = [
  { id: 'frac', tex: '\\frac{a}{b}', insert: '/', title: 'Fracción (a/b)' },
  { id: 'pow', tex: 'x^n', insert: '^', title: 'Exponente' },
  { id: 'sq', tex: 'x^2', insert: '^2', title: 'Al cuadrado' },
  { id: 'sqrt', tex: '\\sqrt{x}', insert: 'sqrt()', title: 'Raíz cuadrada' },
  { id: 'sci', tex: '\\times 10^n', insert: '*10^', title: 'Notación científica' },
  { id: 'sci-3', tex: '\\times 10^{-3}', insert: '*10^-3', title: 'Mili (×10⁻³)' },
  { id: 'pi', tex: '\\pi', insert: 'pi', title: 'Pi' },
  { id: 'neg', tex: '-', insert: '-', title: 'Negativo' },
];

export const PHYSICS_UNIT_KEYS: MiniKey[] = [
  { id: 'ms2', tex: '\\text{m/s}^2', insert: ' m/s² ' },
  { id: 'ms', tex: '\\text{m/s}', insert: ' m/s ' },
  { id: 's', tex: '\\text{s}', insert: ' segundos ' },
  { id: 'm', tex: '\\text{m}', insert: ' metros ' },
  { id: 'kg', tex: '\\text{kg}', insert: ' kg ' },
  { id: 'N', tex: '\\text{N}', insert: ' N ' },
  { id: 'J', tex: '\\text{J}', insert: ' J ' },
  { id: 'V', tex: '\\text{V}', insert: ' voltios ' },
  { id: 'A', tex: '\\text{A}', insert: ' amperios ' },
  { id: 'ohm', tex: '\\Omega', insert: ' ohmios ' },
];

interface ScientificMiniBarProps {
  label?: string;
  keys: MiniKey[];
  onInsert: (snippet: string) => void;
  collapsible?: boolean;
  defaultOpen?: boolean;
  className?: string;
}

export function ScientificMiniBar({
  label = 'Símbolos rápidos',
  keys,
  onInsert,
  collapsible = true,
  defaultOpen = false,
  className,
}: ScientificMiniBarProps) {
  const [open, setOpen] = useState(defaultOpen);

  if (!collapsible) {
    return (
      <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
        <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
        {keys.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-label={k.title ?? k.id}
            title={k.title ?? k.id}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsert(k.insert)}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-card px-2.5 text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-accent hover:text-accent-foreground active:scale-95 cursor-pointer"
          >
            <KatexMath tex={k.tex} />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
          open
            ? 'border-primary/40 bg-accent text-primary'
            : 'border-border bg-muted/40 text-muted-foreground hover:border-primary/30 hover:text-foreground'
        )}
      >
        <Keyboard className="h-3.5 w-3.5" />
        <span>{label}</span>
        <ChevronDown
          className={cn(
            'h-3 w-3 transition-transform duration-150',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-muted/30 p-2.5">
          {keys.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-label={k.title ?? k.id}
              title={k.title ?? k.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onInsert(k.insert)}
              className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-card px-2.5 text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-accent hover:text-accent-foreground active:scale-95 cursor-pointer"
            >
              <KatexMath tex={k.tex} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
