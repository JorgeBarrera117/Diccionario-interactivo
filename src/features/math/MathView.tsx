import { useState } from 'react';
import {
  Calculator,
  Sigma,
  LineChart,
  Grid2X2,
  BarChart3,
  HelpCircle,
} from 'lucide-react';
import { CalculatorTab } from './CalculatorTab';
import { AlgebraTab } from './AlgebraTab';
import { GrapherTab } from './GrapherTab';
import { MatricesTab } from './MatricesTab';
import { StatsTab } from './StatsTab';
import { ActionMenu } from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

type MathSubTab = 'calc' | 'algebra' | 'graph' | 'matrices' | 'stats';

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

export function MathView() {
  const [subTab, setSubTab] = useState<MathSubTab>('calc');
  const [graphExpr, setGraphExpr] = useState<string | undefined>(undefined);

  const activeDef = SUBTABS.find((t) => t.id === subTab) ?? SUBTABS[0];

  return (
    <div className="animate-section-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar scroll-fade-x flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-muted/60 p-1">
          {SUBTABS.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                  active
                    ? 'bg-card text-foreground shadow-2xs ring-1 ring-border'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className={cn('h-3.5 w-3.5', active && 'text-primary')} />
                {t.label}
              </button>
            );
          })}
        </div>

        <ActionMenu
          align="right"
          widthClass="w-72"
          triggerLabel="Guía rápida del modo actual"
          trigger={
            <span className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground cursor-pointer">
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

      {subTab === 'calc' && <CalculatorTab />}
      {subTab === 'algebra' && (
        <AlgebraTab
          onSendToGraph={(expr) => {
            setGraphExpr(expr);
            setSubTab('graph');
          }}
        />
      )}
      {subTab === 'graph' && <GrapherTab initialExpr={graphExpr} />}
      {subTab === 'matrices' && <MatricesTab />}
      {subTab === 'stats' && <StatsTab />}
    </div>
  );
}
