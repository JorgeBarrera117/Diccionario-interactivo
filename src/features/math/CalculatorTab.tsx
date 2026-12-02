import { useState, useMemo } from 'react';
import * as math from 'mathjs';
import {
  Clock,
  Lightbulb,
  MoreVertical,
  ChevronDown,
  Trash2,
  Compass,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatResultNumber, latexToAsciiMath } from '@/lib/mathFormat';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/ui/copy-button';
import { KatexMath } from '@/components/ui/katex-math';
import { MathFormulaInput } from '@/components/ui/math-formula-input';
import {
  ActionMenu,
  ActionMenuItem,
  ContentModal,
} from '@/components/ui/disclosure';

const QUICK_CALC_EXAMPLES = [
  { latex: '\\sqrt{144} + 2^{5}', label: 'Raíz y potencia' },
  { latex: '\\frac{3}{4} + \\frac{5}{8}', label: 'Suma de fracciones' },
  { latex: '\\sin\\left(\\frac{\\pi}{6}\\right) + \\cos\\left(0\\right)', label: 'Trigonometría' },
  { latex: '\\sqrt[3]{27} \\times 10^{2}', label: 'Raíz cúbica y 10ⁿ' },
  { latex: '\\log_{10}\\left(100\\right) + \\ln\\left(e\\right)', label: 'Logaritmos' },
];

interface CalcHistoryEntry {
  latex: string;
  resultTex: string;
}

export function CalculatorTab() {
  const { decimalPlaces, angleUnit, scientificNotation } = useAppStore(
    (s) => s.settings
  );
  const updateSettings = useAppStore((s) => s.updateSettings);

  const [latex, setLatex] = useState('\\sqrt{144} + 2^{5}');
  const [resultTex, setResultTex] = useState('44');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<CalcHistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const computeTex = (rawLatex: string): string | null => {
    const ascii = latexToAsciiMath(rawLatex);
    if (!ascii) return null;
    const scope =
      angleUnit === 'deg'
        ? {
            sin: (x: number) => Math.sin((x * Math.PI) / 180),
            cos: (x: number) => Math.cos((x * Math.PI) / 180),
            tan: (x: number) => Math.tan((x * Math.PI) / 180),
          }
        : {};
    const val = math.evaluate(ascii, scope);
    if (typeof val === 'function') return null;
    return typeof val === 'number'
      ? formatResultNumber(val, decimalPlaces, scientificNotation)
      : math.format(val, { precision: decimalPlaces + 2 });
  };

  // Instant live preview as the user types (heurística #1: visibilidad inmediata)
  const livePreviewTex = useMemo(() => {
    try {
      return computeTex(latex);
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latex, angleUnit, decimalPlaces, scientificNotation]);

  const evaluateLatex = (rawLatex: string) => {
    try {
      const formattedTex = computeTex(rawLatex);
      if (!formattedTex) return;

      setResultTex(formattedTex);
      setError(null);
      setHistory((prev) =>
        [{ latex: rawLatex, resultTex: formattedTex }, ...prev].slice(0, 20)
      );
    } catch {
      setError('Expresión incompleta o inválida');
    }
  };

  const displayTex = error ? null : (livePreviewTex ?? resultTex);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-6">
          {/* Compact Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                updateSettings({ angleUnit: angleUnit === 'rad' ? 'deg' : 'rad' })
              }
              title="Pulsa para alternar entre Radianes y Grados"
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 font-mono text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:bg-muted/70 active:scale-[0.98] cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-primary" />
              <span>{angleUnit === 'deg' ? 'DEG (°)' : 'RAD'}</span>
              <span className="text-muted-foreground">· {decimalPlaces} dec.</span>
            </button>

            <div className="flex items-center gap-1.5">
              <ActionMenu
                align="right"
                widthClass="w-68"
                triggerLabel="Ejemplos de calculadora"
                trigger={
                  <span className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground cursor-pointer">
                    <Lightbulb className="h-3.5 w-3.5 text-primary" />
                    Ejemplos
                    <ChevronDown className="h-3 w-3" />
                  </span>
                }
              >
                {(close) => (
                  <div className="space-y-0.5">
                    {QUICK_CALC_EXAMPLES.map((ex) => (
                      <ActionMenuItem
                        key={ex.latex}
                        label={<KatexMath tex={ex.latex} />}
                        hint={ex.label}
                        onClick={() => {
                          setLatex(ex.latex);
                          evaluateLatex(ex.latex);
                          close();
                        }}
                      />
                    ))}
                  </div>
                )}
              </ActionMenu>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setHistoryOpen(true)}
                className="gap-1.5"
              >
                <Clock className="h-3.5 w-3.5 text-primary" />
                Historial
                {history.length > 0 && (
                  <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                    {history.length}
                  </Badge>
                )}
              </Button>

              <ActionMenu
                align="right"
                widthClass="w-56"
                triggerLabel="Opciones de cálculo"
                trigger={
                  <Button variant="outline" size="icon" title="Opciones">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                }
              >
                {(close) => (
                  <div className="space-y-0.5">
                    <ActionMenuItem
                      icon={<Compass className="h-3.5 w-3.5 text-primary" />}
                      label={`Cambiar a ${angleUnit === 'rad' ? 'Grados (DEG)' : 'Radianes (RAD)'}`}
                      onClick={() => {
                        updateSettings({ angleUnit: angleUnit === 'rad' ? 'deg' : 'rad' });
                        close();
                      }}
                    />
                    <ActionMenuItem
                      icon={<Sparkles className="h-3.5 w-3.5 text-primary" />}
                      label={
                        scientificNotation
                          ? 'Desactivar notación científica'
                          : 'Activar notación científica'
                      }
                      onClick={() => {
                        updateSettings({ scientificNotation: !scientificNotation });
                        close();
                      }}
                    />
                  </div>
                )}
              </ActionMenu>
            </div>
          </div>

          {/* Typing First: 2D Photomath Formula Editor */}
          <MathFormulaInput
            value={latex}
            onChange={(next) => {
              setLatex(next);
              setError(null);
            }}
            onSubmit={() => evaluateLatex(latex)}
            submitLabel="Calcular ="
            preset="calc"
            placeholder="Escribe una expresión..."
          />

          {/* Live + Final Result Display (Apple calm neutral inset + Peak-End Copy) */}
          <div className="rounded-[14px] border border-border bg-muted/55 px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center justify-between gap-3 overflow-x-auto">
                <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                  {error ? 'Error' : livePreviewTex ? 'Resultado en vivo' : 'Resultado'}
                </span>
                {error ? (
                  <span className="text-sm font-medium text-[#ff3b30] dark:text-[#ff453a]">{error}</span>
                ) : (
                  displayTex && (
                    <KatexMath
                      tex={`= ${displayTex}`}
                      className="text-2xl font-semibold text-foreground sm:text-3xl"
                    />
                  )
                )}
              </div>
              {!error && displayTex && (
                <CopyButton
                  text={displayTex.replace(/\\times\s*10\^\{([^}]+)\}/g, 'e$1')}
                  compact
                  label="Copiar resultado"
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KaTeX Calculation History Modal */}
      <ContentModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Historial en KaTeX"
        subtitle="Pulsa cualquier cálculo para volver a editarlo"
        icon={<Clock className="h-4 w-4" />}
        maxWidthClass="max-w-lg"
        headerActions={
          history.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setHistory([])}
              className="h-8 gap-1 text-xs text-muted-foreground hover:text-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Limpiar
            </Button>
          )
        }
      >
        {history.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Aún no hay operaciones registradas en esta sesión.
          </p>
        ) : (
          <ul className="space-y-2">
            {history.map((item, idx) => (
              <li key={`${item.latex}-${idx}`}>
                <button
                  type="button"
                  onClick={() => {
                    setLatex(item.latex);
                    setResultTex(item.resultTex);
                    setHistoryOpen(false);
                  }}
                  className="w-full rounded-xl border border-border bg-muted/30 px-4 py-3 text-right transition-colors hover:border-primary/40 hover:bg-muted cursor-pointer"
                >
                  <div className="overflow-x-auto text-xs text-muted-foreground">
                    <KatexMath tex={item.latex} />
                  </div>
                  <div className="mt-1 text-base font-semibold text-primary">
                    <KatexMath tex={`= ${item.resultTex}`} />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ContentModal>
    </div>
  );
}
