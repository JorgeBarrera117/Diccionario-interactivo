import { lazy, startTransition, Suspense, useState, useMemo } from 'react';
import {
  FlaskConical,
  ArrowLeftRight,
  Wind,
  AlertCircle,
  Grid3X3,
  Scale,
  Beaker,
  Lightbulb,
  ChevronDown,
  PieChart,
  Loader2,
} from 'lucide-react';
import {
  PERIODIC_TABLE,
  parseChemicalFormula,
  resolveFormulaInput,
} from './chemistryData';
import { useAppStore } from '@/store/useAppStore';

const PeriodicTable = lazy(() =>
  import('./PeriodicTable').then((m) => ({ default: m.PeriodicTable }))
);
const PeriodicTablePicker = lazy(() =>
  import('./PeriodicTablePicker').then((m) => ({ default: m.PeriodicTablePicker }))
);
const BalancerTab = lazy(() =>
  import('./BalancerTab').then((m) => ({ default: m.BalancerTab }))
);
const SolutionsTab = lazy(() =>
  import('./SolutionsTab').then((m) => ({ default: m.SolutionsTab }))
);

function ChemTabFallback() {
  return (
    <div className="flex items-center justify-center py-14 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
    </div>
  );
}
import {
  chemToLatex,
  formatResultNumber,
  latexToChemText,
  parseNumericOrMath,
} from '@/lib/mathFormat';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import { cn } from '@/lib/utils';

const SAMPLE_COMPOUNDS = [
  { raw: 'H2O', label: 'Agua' },
  { raw: 'C6H12O6', label: 'Glucosa' },
  { raw: 'H2SO4', label: 'Ác. sulfúrico' },
  { raw: 'NaCl', label: 'Sal' },
  { raw: 'CaSO4*2H2O', label: 'Yeso' },
  { raw: 'C9H8O4', label: 'Aspirina' },
];

const R_GAS = 0.08206;

type ChemTab = 'tools' | 'balancer' | 'solutions' | 'periodic';

interface GasSolution {
  formulaTex: string;
  substitutionTex: string;
  resultTex: string;
}

export function ChemistryView() {
  const { decimalPlaces, scientificNotation } = useAppStore((s) => s.settings);
  const [chemTab, setChemTab] = useState<ChemTab>('tools');

  // 1. Molar Mass Analyzer
  const [formulaLatex, setFormulaLatex] = useState(chemToLatex('C6H12O6'));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [molesOpen, setMolesOpen] = useState(false);
  const [molarMassInput, setMolarMassInput] = useState('180.156');
  const [gramsInput, setGramsInput] = useState('90');
  const [molesInput, setMolesInput] = useState('');

  const popLastToken = (latex: string) =>
    latex
      .trimEnd()
      .replace(
        /(\\mathrm\{[^}]+\}|_\{[^}]+\}|\\rightarrow|\\cdot\s*|\\,|.)\s*$/,
        ''
      );

  // 2. Ideal Gas PV = nRT (live auto-solve + dynamic Incógnita)
  const [gasP, setGasP] = useState('');
  const [gasV, setGasV] = useState('22.4');
  const [gasN, setGasN] = useState('1');
  const [gasT, setGasT] = useState('273.15');

  const analysis = useMemo(() => {
    const trimmed = latexToChemText(formulaLatex);
    if (!trimmed) return null;
    const resolved = resolveFormulaInput(trimmed);
    const counts = parseChemicalFormula(resolved);
    const entries = Object.entries(counts);
    if (entries.length === 0) return { error: 'No se reconocieron elementos válidos.' };

    let totalMass = 0;
    const breakdown: Array<{
      symbol: string;
      name: string;
      count: number;
      atomicMass: number;
      subtotal: number;
      percent: number;
    }> = [];

    for (const [symbol, count] of entries) {
      const elem = PERIODIC_TABLE[symbol];
      if (!elem) {
        return { error: `Elemento desconocido: "${symbol}"` };
      }
      const subtotal = elem.mass * count;
      totalMass += subtotal;
      breakdown.push({
        symbol,
        name: elem.name,
        count,
        atomicMass: elem.mass,
        subtotal,
        percent: 0,
      });
    }

    breakdown.forEach((b) => {
      b.percent = (b.subtotal / totalMass) * 100;
    });

    return {
      resolved,
      latex: chemToLatex(resolved),
      totalMass,
      totalMassTex: formatResultNumber(totalMass, decimalPlaces, scientificNotation),
      breakdown,
    };
  }, [formulaLatex, decimalPlaces, scientificNotation]);

  const convTex = useMemo(() => {
    const mm = parseNumericOrMath(molarMassInput);
    const g = parseNumericOrMath(gramsInput);
    const mol = parseNumericOrMath(molesInput);
    const hasMM = !Number.isNaN(mm) && mm > 0;
    const hasG = !Number.isNaN(g);
    const hasMol = !Number.isNaN(mol);

    if (hasMM && hasG && !hasMol) {
      const res = formatResultNumber(g / mm, decimalPlaces, scientificNotation);
      return `n = \\frac{${g}}{${mm}} = ${res}\\,\\text{mol}`;
    }
    if (hasMM && hasMol && !hasG) {
      const res = formatResultNumber(mol * mm, decimalPlaces, scientificNotation);
      return `m = ${mol} \\cdot ${mm} = ${res}\\,\\text{g}`;
    }
    if (hasG && hasMol && !hasMM && mol !== 0) {
      const res = formatResultNumber(g / mol, decimalPlaces, scientificNotation);
      return `M = \\frac{${g}}{${mol}} = ${res}\\,\\text{g/mol}`;
    }
    return null;
  }, [molarMassInput, gramsInput, molesInput, decimalPlaces, scientificNotation]);

  const gasTarget = useMemo(() => {
    const empty: Array<'P' | 'V' | 'n' | 'T'> = [];
    if (!gasP.trim()) empty.push('P');
    if (!gasV.trim()) empty.push('V');
    if (!gasN.trim()) empty.push('n');
    if (!gasT.trim()) empty.push('T');
    return empty.length === 1 ? empty[0] : null;
  }, [gasP, gasV, gasN, gasT]);

  const gasComputed = useMemo((): {
    solution: (GasSolution & { copy: string }) | null;
    error: string | null;
  } => {
    const parseOpt = (raw: string) => {
      if (!raw.trim()) return null;
      const n = parseNumericOrMath(raw);
      return Number.isNaN(n) ? NaN : n;
    };
    const fields = {
      P: parseOpt(gasP),
      V: parseOpt(gasV),
      n: parseOpt(gasN),
      T: parseOpt(gasT),
    };
    if (Object.values(fields).some((v) => v !== null && Number.isNaN(v))) {
      return { solution: null, error: 'Revisa que los valores ingresados sean numéricos válidos.' };
    }
    const empty = Object.entries(fields).filter(([, v]) => v === null);
    if (empty.length !== 1) {
      return { solution: null, error: null };
    }

    const key = empty[0][0];
    if (key === 'P') {
      if (!fields.V) return { solution: null, error: 'El volumen V debe ser distinto de 0.' };
      const val = (fields.n! * R_GAS * fields.T!) / fields.V!;
      const fVal = formatResultNumber(val, decimalPlaces, scientificNotation);
      return {
        error: null,
        solution: {
          formulaTex: 'P = \\frac{n \\cdot R \\cdot T}{V}',
          substitutionTex: `P = \\frac{${fields.n} \\cdot 0.08206 \\cdot ${fields.T}}{${fields.V}}`,
          resultTex: `P = ${fVal}\\,\\text{atm}`,
          copy: `${fVal} atm`,
        },
      };
    }
    if (key === 'V') {
      if (!fields.P) return { solution: null, error: 'La presión P debe ser distinta de 0.' };
      const val = (fields.n! * R_GAS * fields.T!) / fields.P!;
      const fVal = formatResultNumber(val, decimalPlaces, scientificNotation);
      return {
        error: null,
        solution: {
          formulaTex: 'V = \\frac{n \\cdot R \\cdot T}{P}',
          substitutionTex: `V = \\frac{${fields.n} \\cdot 0.08206 \\cdot ${fields.T}}{${fields.P}}`,
          resultTex: `V = ${fVal}\\,\\text{L}`,
          copy: `${fVal} L`,
        },
      };
    }
    if (key === 'n') {
      if (!fields.T) return { solution: null, error: 'La temperatura T debe ser distinta de 0 K.' };
      const val = (fields.P! * fields.V!) / (R_GAS * fields.T!);
      const fVal = formatResultNumber(val, decimalPlaces, scientificNotation);
      return {
        error: null,
        solution: {
          formulaTex: 'n = \\frac{P \\cdot V}{R \\cdot T}',
          substitutionTex: `n = \\frac{${fields.P} \\cdot ${fields.V}}{0.08206 \\cdot ${fields.T}}`,
          resultTex: `n = ${fVal}\\,\\text{mol}`,
          copy: `${fVal} mol`,
        },
      };
    }
    if (!fields.n) return { solution: null, error: 'Los moles n deben ser distintos de 0.' };
    const val = (fields.P! * fields.V!) / (fields.n! * R_GAS);
    const fVal = formatResultNumber(val, decimalPlaces, scientificNotation);
    const cVal = formatResultNumber(val - 273.15, 2, false);
    return {
      error: null,
      solution: {
        formulaTex: 'T = \\frac{P \\cdot V}{n \\cdot R}',
        substitutionTex: `T = \\frac{${fields.P} \\cdot ${fields.V}}{${fields.n} \\cdot 0.08206}`,
        resultTex: `T = ${fVal}\\,\\text{K} \\; (${cVal}\\,^\\circ\\text{C})`,
        copy: `${fVal} K (${cVal} °C)`,
      },
    };
  }, [gasP, gasV, gasN, gasT, decimalPlaces, scientificNotation]);

  return (
    <div className="animate-section-in space-y-3 sm:space-y-4">
      <div className="no-scrollbar scroll-fade-x flex max-w-full items-center gap-0.5 overflow-x-auto rounded-[11px] border border-border bg-muted/70 p-0.5 sm:inline-flex sm:gap-1">
        {(
          [
            { id: 'tools', short: 'Masa', label: 'Masa Molar y Gases', icon: FlaskConical },
            { id: 'balancer', short: 'Balancear', label: 'Balanceador', icon: Scale },
            { id: 'solutions', short: 'pH / Sol.', label: 'Disoluciones y pH', icon: Beaker },
            { id: 'periodic', short: 'Tabla', label: 'Tabla Periódica (118)', icon: Grid3X3 },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = chemTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => startTransition(() => setChemTab(t.id))}
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-xs font-medium transition-colors sm:gap-1.5 sm:px-3 cursor-pointer',
                active
                  ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] ring-1 ring-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className={cn('h-3.5 w-3.5 shrink-0', active && 'text-primary')} />
              <span className="sm:hidden">{t.short}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>

      {chemTab !== 'tools' && (
        <Suspense fallback={<ChemTabFallback />}>
          {chemTab === 'balancer' && <BalancerTab />}
          {chemTab === 'solutions' && <SolutionsTab />}
          {chemTab === 'periodic' && (
            <PeriodicTable
              onInsertElement={(sym) => {
                startTransition(() => {
                  setFormulaLatex((prev) => `${prev}\\mathrm{${sym}}`);
                  setChemTab('tools');
                });
              }}
            />
          )}
        </Suspense>
      )}

      {chemTab === 'tools' && (
        <div className="mx-auto max-w-3xl space-y-3">
          {/* Hero Typing Card: Molar Mass */}
          <Card>
            <CardContent className="space-y-3 p-3.5 sm:space-y-4 sm:p-5">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground sm:text-sm">
                  <FlaskConical className="h-3.5 w-3.5 text-primary sm:h-4 sm:w-4" />
                  Masa Molar
                </div>

                <div className="flex items-center gap-1">
                  <ActionMenu
                    align="right"
                    widthClass="w-56"
                    triggerLabel="Compuestos de ejemplo"
                    trigger={
                      <span className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground cursor-pointer">
                        <Lightbulb className="h-3.5 w-3.5 text-primary" />
                        <span className="hidden sm:inline">Compuestos</span>
                        <span className="sm:hidden">Ejemplos</span>
                        <ChevronDown className="h-3 w-3" />
                      </span>
                    }
                  >
                    {(close) => (
                      <div className="space-y-0.5">
                        {SAMPLE_COMPOUNDS.map((c) => (
                          <ActionMenuItem
                            key={c.raw}
                            label={<KatexMath tex={chemToLatex(c.raw)} />}
                            hint={c.label}
                            onClick={() => {
                              setFormulaLatex(chemToLatex(c.raw));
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
                    onClick={() => setPickerOpen(true)}
                    className="h-8 gap-1 px-2.5 text-xs text-foreground"
                  >
                    <Grid3X3 className="h-3.5 w-3.5 text-primary" />
                    <span className="sm:hidden">Tabla</span>
                    <span className="hidden sm:inline">Tabla Periódica</span>
                  </Button>
                </div>
              </div>

              <MathFormulaInput
                value={formulaLatex}
                onChange={setFormulaLatex}
                preset="chemistry"
                placeholder="Ej: C₆H₁₂O₆, Ca(OH)₂, agua..."
              />

              {analysis && 'error' in analysis && (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {analysis.error}
                </div>
              )}

              {analysis && !('error' in analysis) && (
                <div className="space-y-3">
                  <div className="flex flex-col gap-3 rounded-[14px] border border-border bg-muted/55 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 overflow-x-auto text-center sm:text-left">
                      <KatexMath
                        tex={`M\\left(${analysis.latex}\\right) = ${analysis.totalMassTex}\\,\\text{g/mol}`}
                        display
                        className="text-base font-semibold text-foreground sm:text-lg"
                      />
                    </div>
                    <div className="flex w-full shrink-0 items-center gap-1.5 sm:w-auto">
                      <CopyButton
                        text={`${analysis.totalMassTex} g/mol`}
                        compact
                        label="Copiar masa molar"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 sm:flex-none"
                        onClick={() => {
                          setMolarMassInput(analysis.totalMass.toFixed(3));
                          setMolesOpen(true);
                        }}
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5 text-primary" />
                        Usar en Moles
                      </Button>
                    </div>
                  </div>

                  <DisclosureAccordion
                    title="Desglose elemental (%)"
                    icon={<PieChart className="h-4 w-4" />}
                    badge={
                      <Badge variant="secondary">
                        {analysis.breakdown.length} elementos
                      </Badge>
                    }
                  >
                    <div className="space-y-2.5">
                      {analysis.breakdown.map((b) => (
                        <div key={b.symbol} className="space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-foreground">
                              <KatexMath tex={`\\mathrm{${b.symbol}}`} /> · {b.name}
                            </span>
                            <span className="text-muted-foreground">
                              <KatexMath
                                tex={`${b.count} \\times ${b.atomicMass} = ${b.subtotal.toFixed(2)}\\,\\text{g}\\; (${b.percent.toFixed(1)}\\%)`}
                              />
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${Math.min(100, b.percent)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </DisclosureAccordion>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Secondary Tools in Clean Accordions */}
          <DisclosureAccordion
            title="Conversor Masa ↔ Moles"
            subtitle="Calcula moles, gramos o masa molar dejando 1 campo vacío"
            icon={<ArrowLeftRight className="h-4 w-4" />}
            badge={
              <span className="rounded-lg border border-border bg-muted/50 px-2 py-0.5 text-xs">
                <KatexMath tex="n = \frac{m}{M}" />
              </span>
            }
            open={molesOpen}
            onOpenChange={setMolesOpen}
          >
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    <KatexMath tex="M\;(\text{g/mol})" />
                  </label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={molarMassInput}
                    onChange={(e) => setMolarMassInput(e.target.value)}
                    placeholder="g/mol"
                    className="h-10 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    <KatexMath tex="m\;(\text{g})" />
                  </label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={gramsInput}
                    onChange={(e) => setGramsInput(e.target.value)}
                    placeholder="g"
                    className="h-10 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    <KatexMath tex="n\;(\text{mol})" />
                  </label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={molesInput}
                    onChange={(e) => setMolesInput(e.target.value)}
                    placeholder="mol"
                    className="h-10 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-muted/55 px-4 py-3 text-foreground">
                <div className="min-w-0 flex-1 overflow-x-auto text-center">
                  {convTex ? (
                    <KatexMath tex={convTex} display className="text-base font-semibold" />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Completa 2 valores para calcular el tercero automáticamente.
                    </span>
                  )}
                </div>
                {convTex && (
                  <CopyButton
                    text={convTex.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)').replace(/\\,|\\cdot|\\text\{([^}]+)\}/g, '$1')}
                    compact
                    label="Copiar conversión de moles"
                  />
                )}
              </div>
            </div>
          </DisclosureAccordion>

          <DisclosureAccordion
            title="Ley de Gases Ideales"
            subtitle="Despeja presión, volumen, moles o temperatura (R = 0.08206)"
            icon={<Wind className="h-4 w-4" />}
            badge={
              <span className="rounded-lg border border-border bg-muted/50 px-2 py-0.5 text-xs">
                <KatexMath tex="PV = nRT" />
              </span>
            }
          >
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(
                  [
                    { id: 'P', tex: 'P\\;(\\text{atm})', val: gasP, set: setGasP, ph: 'atm' },
                    { id: 'V', tex: 'V\\;(\\text{L})', val: gasV, set: setGasV, ph: 'Litros' },
                    { id: 'n', tex: 'n\\;(\\text{mol})', val: gasN, set: setGasN, ph: 'Moles' },
                    { id: 'T', tex: 'T\\;(\\text{K})', val: gasT, set: setGasT, ph: 'Kelvin' },
                  ] as const
                ).map((f) => {
                  const isTarget = gasTarget === f.id;
                  return (
                    <div key={f.id} className="space-y-1">
                      <label className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
                        <KatexMath tex={f.tex} />
                        {isTarget && (
                          <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                            Incógnita
                          </span>
                        )}
                      </label>
                      <Input
                        type="text"
                        inputMode="decimal"
                        value={f.val}
                        onChange={(e) => f.set(e.target.value)}
                        placeholder={isTarget ? 'Se despeja' : f.ph}
                        className={cn(
                          'h-10 font-mono',
                          isTarget && 'border-dashed border-primary/60 bg-primary/[0.05]'
                        )}
                      />
                    </div>
                  );
                })}
              </div>

              {gasComputed.error && (
                <p className="text-xs font-medium text-[#ff3b30] dark:text-[#ff453a]">
                  {gasComputed.error}
                </p>
              )}

              <div className="rounded-[14px] border border-border bg-muted/55 p-4">
                {gasComputed.solution ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5 text-center">
                      <div className="overflow-x-auto text-xs text-muted-foreground">
                        <KatexMath
                          tex={`${gasComputed.solution.formulaTex} \\implies ${gasComputed.solution.substitutionTex}`}
                          display
                        />
                      </div>
                      <div className="text-lg font-semibold text-foreground">
                        <KatexMath tex={gasComputed.solution.resultTex} display />
                      </div>
                    </div>
                    <CopyButton
                      text={gasComputed.solution.copy}
                      compact
                      label="Copiar resultado de gas ideal"
                    />
                  </div>
                ) : (
                  <p className="text-center text-xs text-muted-foreground">
                    Deja exactamente 1 variable vacía para despejarla en vivo.
                  </p>
                )}
              </div>
            </div>
          </DisclosureAccordion>
        </div>
      )}

      {pickerOpen && (
        <Suspense fallback={null}>
          <PeriodicTablePicker
            open={pickerOpen}
            onClose={() => setPickerOpen(false)}
            currentLatex={formulaLatex}
            mode="formula"
            onAppendLatex={(chunk) => setFormulaLatex((prev) => `${prev}${chunk}`)}
            onBackspace={() => setFormulaLatex((prev) => popLastToken(prev))}
          />
        </Suspense>
      )}
    </div>
  );
}
