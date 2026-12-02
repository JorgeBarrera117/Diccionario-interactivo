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
  ArrowLeftRight,
  CornerDownLeft,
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

function numberToFractionLatex(val: number): string | null {
  if (!Number.isFinite(val) || Number.isInteger(val)) return null;
  const maxDen = 10000;
  let bestNum = 1;
  let bestDen = 1;
  let bestErr = Math.abs(val - 1);
  const sign = val < 0 ? -1 : 1;
  const abs = Math.abs(val);

  for (let den = 2; den <= maxDen; den++) {
    const num = Math.round(abs * den);
    const err = Math.abs(abs - num / den);
    if (err < bestErr) {
      bestErr = err;
      bestNum = num;
      bestDen = den;
      if (err < 1e-9) break;
    }
  }
  if (bestErr > 1e-6 || bestDen === 1) return null;
  const prefix = sign < 0 ? '-' : '';
  return `${prefix}\\frac{${bestNum}}{${bestDen}}`;
}

export function CalculatorTab() {
  const { decimalPlaces, angleUnit, scientificNotation } = useAppStore(
    (s) => s.settings
  );
  const updateSettings = useAppStore((s) => s.updateSettings);
  const history = useAppStore((s) => s.calcHistory);
  const addCalcHistory = useAppStore((s) => s.addCalcHistory);
  const clearCalcHistory = useAppStore((s) => s.clearCalcHistory);

  const [latex, setLatex] = useState('\\sqrt{144} + 2^{5}');
  const [resultTex, setResultTex] = useState('44');
  const [lastNumeric, setLastNumeric] = useState<number | null>(44);
  const [preferFraction, setPreferFraction] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const evaluateValue = (rawLatex: string): { tex: string; num: number | null } | null => {
    const ascii = latexToAsciiMath(rawLatex);
    if (!ascii) return null;
    const scope: Record<string, unknown> = {
      ...(angleUnit === 'deg'
        ? {
            sin: (x: number) => Math.sin((x * Math.PI) / 180),
            cos: (x: number) => Math.cos((x * Math.PI) / 180),
            tan: (x: number) => Math.tan((x * Math.PI) / 180),
          }
        : {}),
      ...(lastNumeric !== null ? { Ans: lastNumeric, ans: lastNumeric } : {}),
    };
    const val = math.evaluate(ascii, scope);
    if (typeof val === 'function') return null;
    if (typeof val === 'number') {
      return {
        tex: formatResultNumber(val, decimalPlaces, scientificNotation),
        num: Number.isFinite(val) ? val : null,
      };
    }
    return {
      tex: math.format(val, { precision: decimalPlaces + 2 }),
      num: null,
    };
  };

  // Instant live preview as the user types
  const livePreview = useMemo(() => {
    try {
      return evaluateValue(latex);
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latex, angleUnit, decimalPlaces, scientificNotation, lastNumeric]);

  const evaluateLatex = (rawLatex: string) => {
    try {
      const evaluated = evaluateValue(rawLatex);
      if (!evaluated) return;

      setResultTex(evaluated.tex);
      if (evaluated.num !== null) setLastNumeric(evaluated.num);
      setError(null);
      addCalcHistory({
        latex: rawLatex,
        resultTex: evaluated.tex,
        numericVal: evaluated.num ?? undefined,
      });
    } catch {
      setError('Expresión incompleta o inválida');
    }
  };

  const activeNumeric = error ? null : (livePreview?.num ?? lastNumeric);
  const fractionTex = useMemo(
    () => (activeNumeric !== null ? numberToFractionLatex(activeNumeric) : null),
    [activeNumeric]
  );
  const decimalTex = error ? null : (livePreview?.tex ?? resultTex);
  const displayTex = preferFraction && fractionTex ? fractionTex : decimalTex;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:space-y-4 sm:p-5">
          {/* Sleek Single-Row Secondary Controls */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  updateSettings({ angleUnit: angleUnit === 'rad' ? 'deg' : 'rad' })
                }
                title="Pulsa para alternar entre Radianes y Grados"
                className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-border bg-card px-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground transition-colors hover:bg-muted/70 active:scale-[0.98] sm:px-2.5 cursor-pointer"
              >
                <Compass className="h-3 w-3 text-primary" />
                <span>{angleUnit === 'deg' ? 'DEG' : 'RAD'}</span>
                <span className="hidden text-muted-foreground sm:inline">· {decimalPlaces}d</span>
              </button>

              {lastNumeric !== null && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setLatex((prev) => `${prev}${formatResultNumber(lastNumeric, decimalPlaces, false)}`)
                  }
                  title={`Insertar último resultado (${lastNumeric})`}
                  className="h-8 gap-1 px-2 font-mono text-[11px]"
                >
                  <CornerDownLeft className="h-3 w-3 text-primary" />
                  Ans
                </Button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <ActionMenu
                align="right"
                widthClass="w-68"
                triggerLabel="Ejemplos de calculadora"
                trigger={
                  <span className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground cursor-pointer">
                    <Lightbulb className="h-3.5 w-3.5 text-primary" />
                    <span className="hidden sm:inline">Ejemplos</span>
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
                className="h-8 gap-1 px-2 text-xs sm:px-2.5"
                title="Historial de cálculos"
              >
                <Clock className="h-3.5 w-3.5 text-primary" />
                <span className="hidden sm:inline">Historial</span>
                {history.length > 0 && (
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    {history.length}
                  </Badge>
                )}
              </Button>

              <ActionMenu
                align="right"
                widthClass="w-56"
                triggerLabel="Opciones de cálculo"
                trigger={
                  <Button variant="outline" size="icon" className="h-8 w-8" title="Opciones">
                    <MoreVertical className="h-3.5 w-3.5" />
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

          {/* Live + Final Result Display (Apple calm neutral inset + S⇔D + Copy) */}
          <div className="rounded-[14px] border border-border bg-muted/55 px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center justify-between gap-3 overflow-x-auto">
                <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                  {error ? 'Error' : livePreview ? 'Resultado en vivo' : 'Resultado'}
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
                <div className="flex shrink-0 items-center gap-1.5">
                  {fractionTex && (
                    <Button
                      variant={preferFraction ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => setPreferFraction((v) => !v)}
                      title="Alternar entre Fracción exacta y Decimal (S⇔D)"
                      className="font-mono text-xs"
                    >
                      <ArrowLeftRight className="h-3 w-3 text-primary" />
                      S⇔D
                    </Button>
                  )}
                  <CopyButton
                    text={(decimalTex ?? displayTex).replace(/\\times\s*10\^\{([^}]+)\}/g, 'e$1')}
                    compact
                    label="Copiar resultado"
                  />
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Persisted KaTeX Calculation History Modal */}
      <ContentModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Historial en KaTeX"
        subtitle="Guardado automáticamente · pulsa cualquier cálculo para editarlo"
        icon={<Clock className="h-4 w-4" />}
        maxWidthClass="max-w-lg"
        headerActions={
          history.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearCalcHistory}
              className="h-9 gap-1 text-xs text-muted-foreground hover:text-[#ff3b30] dark:hover:text-[#ff453a]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Limpiar
            </Button>
          )
        }
      >
        {history.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Aún no hay operaciones guardadas. Pulsa «Calcular =» para registrar tus cálculos.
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
                    if (item.numericVal !== undefined) setLastNumeric(item.numericVal);
                    setHistoryOpen(false);
                  }}
                  className="w-full rounded-[12px] border border-border bg-muted/35 px-4 py-3 text-right transition-colors hover:bg-muted cursor-pointer"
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
