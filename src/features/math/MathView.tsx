import { lazy, startTransition, Suspense, useState } from 'react';
import {
  Calculator,
  Sigma,
  LineChart,
  Grid2X2,
  BarChart3,
  HelpCircle,
  Loader2,
} from 'lucide-react';
import { CalculatorTab } from './CalculatorTab';
import { ActionMenu } from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

const AlgebraTab = lazy(() =>
  import('./AlgebraTab').then((m) => ({ default: m.AlgebraTab }))
);
const GrapherTab = lazy(() =>
  import('./GrapherTab').then((m) => ({ default: m.GrapherTab }))
);
const MatricesTab = lazy(() =>
  import('./MatricesTab').then((m) => ({ default: m.MatricesTab }))
);
const StatsTab = lazy(() =>
  import('./StatsTab').then((m) => ({ default: m.StatsTab }))
);

type MathSubTab = 'calc' | 'algebra' | 'graph' | 'matrices' | 'stats';

const SHORT_LABELS: Record<MathSubTab, string> = {
  calc: 'Calc',
  algebra: 'Álgebra',
  graph: 'Gráfica',
  matrices: 'Matrices',
  stats: 'Estad.',
};

const SUBTABS: Array<{
  id: MathSubTab;
  label: string;
  tip: string;
  icon: typeof Calculator;
}> = [
  {
    id: 'calc',
    label: 'Calculadora',
    tip: 'Escribe expresiones directamente o abre el teclado matemático para fracciones, potencias y funciones. Cambia DEG/RAD desde el menú ⋮.',
    icon: Calculator,
  },
  {
    id: 'algebra',
    label: 'Álgebra y Cálculo',
    tip: 'Resuelve ecuaciones lineales, cuadráticas, multivariable, derivadas e integrales. El procedimiento paso a paso se despliega debajo del resultado.',
    icon: Sigma,
  },
  {
    id: 'graph',
    label: 'Graficador',
    tip: 'Separa varias funciones con ";" (ej. x² - 4; sin(x)) o escribe ecuaciones implícitas como x² + y² = 9. Arrastra el plano para moverte.',
    icon: LineChart,
  },
  {
    id: 'matrices',
    label: 'Matrices',
    tip: 'Opera matrices 2×2 y 3×3: suma, resta, producto, determinante, transpuesta, inversa y traza. Acepta fracciones como 1/2 en cada celda.',
    icon: Grid2X2,
  },
  {
    id: 'stats',
    label: 'Estadística',
    tip: 'Ingresa datos separados por comas o espacios (admite fracciones y raíces). Expande métricas avanzadas o el histograma cuando los necesites.',
    icon: BarChart3,
  },
];

function TabFallback() {
  return (
    <div className="flex items-center justify-center py-14 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
    </div>
  );
}

export function MathView() {
  const [subTab, setSubTab] = useState<MathSubTab>('calc');
  const [graphExpr, setGraphExpr] = useState<string | undefined>(undefined);

  const activeDef = SUBTABS.find((t) => t.id === subTab) ?? SUBTABS[0];

  return (
    <div className="animate-section-in space-y-3 sm:space-y-4">
      <div className="flex items-center justify-between gap-1.5">
        <div className="no-scrollbar scroll-fade-x flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto rounded-[11px] border border-border bg-muted/70 p-0.5 sm:flex-none sm:gap-1">
          {SUBTABS.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => startTransition(() => setSubTab(t.id))}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-xs font-medium transition-colors sm:gap-1.5 sm:px-3 cursor-pointer',
                  active
                    ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] ring-1 ring-border/60'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className={cn('h-3.5 w-3.5 shrink-0', active && 'text-primary')} />
                <span className="sm:hidden">{SHORT_LABELS[t.id]}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            );
          })}
        </div>

        <ActionMenu
          align="right"
          widthClass="w-72"
          triggerLabel="Guía rápida del modo actual"
          trigger={
            <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[9px] border border-border bg-card px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground sm:px-2.5 cursor-pointer">
              <HelpCircle className="h-3.5 w-3.5 text-primary" />
              <span className="hidden sm:inline">Guía</span>
            </span>
          }
        >
          {() => (
            <div className="space-y-1.5 p-2.5">
              <div className="text-xs font-semibold text-primary">
                Guía · {activeDef.label}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {activeDef.tip}
              </p>
            </div>
          )}
        </ActionMenu>
      </div>

      <Suspense fallback={<TabFallback />}>
        {subTab === 'calc' && <CalculatorTab />}
        {subTab === 'algebra' && (
          <AlgebraTab
            onSendToGraph={(expr) => {
              startTransition(() => {
                setGraphExpr(expr);
                setSubTab('graph');
              });
            }}
          />
        )}
        {subTab === 'graph' && <GrapherTab initialExpr={graphExpr} />}
        {subTab === 'matrices' && <MatricesTab />}
        {subTab === 'stats' && <StatsTab />}
      </Suspense>
    </div>
  );
}
