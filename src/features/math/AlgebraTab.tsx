import { useState } from 'react';
import {
  Loader2,
  AlertCircle,
  LineChart,
  Lightbulb,
  ChevronDown,
  ListOrdered,
} from 'lucide-react';
import {
  solveAlgebra,
  type AlgebraMode,
  type AlgebraResult,
} from './algebraSolver';
import { latexToAsciiMath } from '@/lib/mathFormat';
import { useAppStore } from '@/store/useAppStore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/ui/copy-button';
import { KatexMath } from '@/components/ui/katex-math';
import { MathFormulaInput } from '@/components/ui/math-formula-input';
import {
  ActionMenu,
  ActionMenuItem,
  DisclosureAccordion,
} from '@/components/ui/disclosure';

const MODES: Array<{
  id: AlgebraMode;
  label: string;
  badgeTex: string;
  examples: Array<{ latex: string; labelTex?: string }>;
}> = [
  {
    id: 'solve',
    label: 'Resolver',
    badgeTex: 'x = ?',
    examples: [
      { latex: 'x^{2} - 5x + 6 = 0' },
      { latex: '\\frac{2x + 4}{3} = 6' },
      { latex: '3x + 2y = 12' },
    ],
  },
  {
    id: 'simplify',
    label: 'Simplificar',
    badgeTex: '\\equiv',
    examples: [
      { latex: '2x + 3x - 4 + 10' },
      { latex: '\\frac{4x^{2} + 2x}{2x}' },
    ],
  },
  {
    id: 'expand',
    label: 'Expandir',
    badgeTex: '(a+b)^n',
    examples: [
      { latex: '\\left(x + 2\\right)^{2}' },
      { latex: '\\left(x + 1\\right)\\left(x - 3\\right)' },
    ],
  },
  {
    id: 'factor',
    label: 'Factorizar',
    badgeTex: '(x+a)(x+b)',
    examples: [{ latex: 'x^{2} - 9' }, { latex: 'x^{2} + 5x + 6' }],
  },
  {
    id: 'derive',
    label: 'Derivar',
    badgeTex: '\\frac{d}{dx}',
    examples: [
      { latex: 'x^{3} + 2x^{2} - 5x', labelTex: '\\frac{d}{dx}(x^3 + 2x^2 - 5x)' },
      { latex: 'x^{2} \\cdot \\sin\\left(x\\right)', labelTex: '\\frac{d}{dx}(x^2 \\sin x)' },
    ],
  },
  {
    id: 'integrate',
    label: 'Integrar',
    badgeTex: '\\int dx',
    examples: [
      { latex: 'x^{2} + 2x', labelTex: '\\int (x^2 + 2x)\\,dx' },
      { latex: '\\cos\\left(x\\right)', labelTex: '\\int \\cos(x)\\,dx' },
    ],
  },
  {
    id: 'eval',
    label: 'Evaluar',
    badgeTex: 'f(x_0)',
    examples: [
      { latex: '\\sqrt{16} + 2\\pi' },
      { latex: '\\frac{2^{8}}{4}' },
    ],
  },
];

interface AlgebraTabProps {
  onSendToGraph: (expr: string) => void;
}

export function AlgebraTab({ onSendToGraph }: AlgebraTabProps) {
  const experienceLevel = useAppStore((s) => s.settings.experienceLevel);
  const [mode, setMode] = useState<AlgebraMode>('solve');
  const [latex, setLatex] = useState('x^{2} - 5x + 6 = 0');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AlgebraResult | null>(null);

  const currentMode = MODES.find((m) => m.id === mode) ?? MODES[0];

  const handleSolve = async (latexOverride?: string) => {
    const rawLatex = latexOverride ?? latex;
    const ascii = latexToAsciiMath(rawLatex);
    setError(null);
    setLoading(true);
    try {
      const res = await solveAlgebra(mode, ascii);
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(
        err instanceof Error ? err.message : 'Error al procesar la expresión.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-6">
          {/* Clean Single-Row Operation Picker + Examples Dropdown (Apple HIG) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ActionMenu
              align="left"
              widthClass="w-60"
              triggerLabel="Seleccionar operación algebraica"
              trigger={
                <span className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-[var(--apple-shadow-card)] transition-colors hover:bg-muted/70 cursor-pointer">
                  <KatexMath tex={currentMode.badgeTex} className="text-primary" />
                  <span>{currentMode.label}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </span>
              }
            >
              {(close) => (
                <div className="space-y-0.5">
                  {MODES.map((m) => (
                    <ActionMenuItem
                      key={m.id}
                      label={m.label}
                      hint={<KatexMath tex={m.badgeTex} className="text-primary" />}
                      active={mode === m.id}
                      onClick={() => {
                        setMode(m.id);
                        setLatex(m.examples[0].latex);
                        setResult(null);
                        setError(null);
                        close();
                      }}
                    />
                  ))}
                </div>
              )}
            </ActionMenu>

            <ActionMenu
              align="right"
              widthClass="w-68"
              triggerLabel="Ejercicios de ejemplo"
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
                  <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Ejemplos · {currentMode.label}
                  </div>
                  {currentMode.examples.map((ex) => (
                    <ActionMenuItem
                      key={ex.latex}
                      label={<KatexMath tex={ex.labelTex ?? ex.latex} />}
                      onClick={() => {
                        setLatex(ex.latex);
                        close();
                        void handleSolve(ex.latex);
                      }}
                    />
                  ))}
                </div>
              )}
            </ActionMenu>
          </div>

          {/* Primary Typing Stage */}
          <MathFormulaInput
            value={latex}
            onChange={setLatex}
            onSubmit={() => void handleSolve()}
            submitLabel={loading ? 'Procesando...' : currentMode.label}
            preset="algebra"
            placeholder="Ingresa tu ecuación o expresión..."
          />
        </CardContent>
      </Card>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Resolviendo paso a paso...
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-[14px] border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-3">
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2.5">
                <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                  <span className="shrink-0 font-semibold uppercase tracking-wider">
                    {currentMode.label}
                  </span>
                  <span>→</span>
                  <span className="truncate font-mono text-foreground">
                    <KatexMath tex={latex} />
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CopyButton
                    text={latexToAsciiMath(result.summaryTex) || result.summaryTex}
                    compact
                    label="Copiar resultado"
                  />
                  {result.graphExpr && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onSendToGraph(result.graphExpr!)}
                    >
                      <LineChart className="h-4 w-4 text-primary" />
                      Graficar
                    </Button>
                  )}
                </div>
              </div>
              <div className="overflow-x-auto rounded-[12px] border border-border bg-muted/55 px-4 py-3 text-center text-xl font-semibold text-foreground">
                <KatexMath tex={result.summaryTex} display />
              </div>
            </CardContent>
          </Card>

          {result.steps.length > 0 && (
            <DisclosureAccordion
              key={`${experienceLevel}-${result.summaryTex}`}
              defaultOpen={experienceLevel === 'student'}
              title="Procedimiento paso a paso"
              subtitle="Expande para ver el desarrollo detallado"
              icon={<ListOrdered className="h-4 w-4" />}
              badge={
                <Badge variant="secondary">
                  {result.steps.length} {result.steps.length === 1 ? 'paso' : 'pasos'}
                </Badge>
              }
            >
              <div className="space-y-3">
                {result.steps.map((step) => (
                  <div
                    key={step.num}
                    className="rounded-xl border border-border bg-muted/20 p-3.5"
                  >
                    <div className="mb-2 flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {step.num}
                      </span>
                      <h4 className="text-sm font-semibold text-foreground">
                        {step.title}
                      </h4>
                    </div>
                    <div className="space-y-2 pl-8">
                      {step.steps.map((line, i) => (
                        <div key={i} className="space-y-1">
                          {line.desc && (
                            <p className="text-xs text-muted-foreground">
                              {line.desc}
                            </p>
                          )}
                          <div className="overflow-x-auto rounded-lg bg-card px-3 py-2">
                            <KatexMath tex={line.tex} display />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </DisclosureAccordion>
          )}
        </div>
      )}
    </div>
  );
}
