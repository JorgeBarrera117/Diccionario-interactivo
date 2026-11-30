import { useState, useMemo } from 'react';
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
} from 'lucide-react';
import {
  PERIODIC_TABLE,
  parseChemicalFormula,
  resolveFormulaInput,
} from './chemistryData';
import { PeriodicTable } from './PeriodicTable';
import { PeriodicTablePicker } from './PeriodicTablePicker';
import { BalancerTab } from './BalancerTab';
import { SolutionsTab } from './SolutionsTab';
import { useAppStore } from '@/store/useAppStore';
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

  // 2. Ideal Gas PV = nRT
  const [gasP, setGasP] = useState('');
  const [gasV, setGasV] = useState('22.4');
  const [gasN, setGasN] = useState('1');
  const [gasT, setGasT] = useState('273.15');
  const [gasSolution, setGasSolution] = useState<GasSolution | null>(null);
  const [gasError, setGasError] = useState<string | null>(null);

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

  const solveIdealGas = () => {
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
      setGasError('Revisa que los valores ingresados sean numéricos válidos.');
      setGasSolution(null);
      return;
    }
    const empty = Object.entries(fields).filter(([, v]) => v === null);
    if (empty.length !== 1) {
      setGasError('Deja exactamente un campo vacío para despejarlo.');
      setGasSolution(null);
      return;
    }

    const key = empty[0][0];
    setGasError(null);

    if (key === 'P') {
      const val = (fields.n! * R_GAS * fields.T!) / fields.V!;
      const fVal = formatResultNumber(val, decimalPlaces, scientificNotation);
      setGasSolution({
        formulaTex: 'P = \\frac{n \\cdot R \\cdot T}{V}',
        substitutionTex: `P = \\frac{${fields.n} \\cdot 0.08206 \\cdot ${fields.T}}{${fields.V}}`,
        resultTex: `P = ${fVal}\\,\\text{atm}`,
      });
    } else if (key === 'V') {
      const val = (fields.n! * R_GAS * fields.T!) / fields.P!;
      const fVal = formatResultNumber(val, decimalPlaces, scientificNotation);
      setGasSolution({
        formulaTex: 'V = \\frac{n \\cdot R \\cdot T}{P}',
        substitutionTex: `V = \\frac{${fields.n} \\cdot 0.08206 \\cdot ${fields.T}}{${fields.P}}`,
        resultTex: `V = ${fVal}\\,\\text{L}`,
      });
    } else if (key === 'n') {
      const val = (fields.P! * fields.V!) / (R_GAS * fields.T!);
      const fVal = formatResultNumber(val, decimalPlaces, scientificNotation);
      setGasSolution({
        formulaTex: 'n = \\frac{P \\cdot V}{R \\cdot T}',
        substitutionTex: `n = \\frac{${fields.P} \\cdot ${fields.V}}{0.08206 \\cdot ${fields.T}}`,
        resultTex: `n = ${fVal}\\,\\text{mol}`,
      });
    } else {
      const val = (fields.P! * fields.V!) / (fields.n! * R_GAS);
      const fVal = formatResultNumber(val, decimalPlaces, scientificNotation);
      const cVal = formatResultNumber(val - 273.15, 2, false);
      setGasSolution({
        formulaTex: 'T = \\frac{P \\cdot V}{n \\cdot R}',
        substitutionTex: `T = \\frac{${fields.P} \\cdot ${fields.V}}{${fields.n} \\cdot 0.08206}`,
        resultTex: `T = ${fVal}\\,\\text{K} \\; (${cVal}\\,^\\circ\\text{C})`,
      });
    }
  };

  return (
    <div className="animate-section-in space-y-5">
      <div className="no-scrollbar scroll-fade-x inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-muted/60 p-1">
        {(
          [
            { id: 'tools', label: 'Masa Molar y Gases', icon: FlaskConical },
            { id: 'balancer', label: 'Balanceador', icon: Scale },
            { id: 'solutions', label: 'Disoluciones y pH', icon: Beaker },
            { id: 'periodic', label: 'Tabla Periódica (118)', icon: Grid3X3 },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = chemTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setChemTab(t.id)}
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

      {chemTab === 'balancer' && <BalancerTab />}
      {chemTab === 'solutions' && <SolutionsTab />}
      {chemTab === 'periodic' && (
        <PeriodicTable
          onInsertElement={(sym) => {
            setFormulaLatex((prev) => `${prev}\\mathrm{${sym}}`);
            setChemTab('tools');
          }}
        />
      )}

      {chemTab === 'tools' && (
        <div className="mx-auto max-w-3xl space-y-4">
          {/* Hero Typing Card: Molar Mass */}
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <FlaskConical className="h-4 w-4 text-primary" />
                  Masa Molar
                </div>

                <div className="flex items-center gap-1.5">
                  <ActionMenu
                    align="right"
                    widthClass="w-56"
                    triggerLabel="Compuestos de ejemplo"
                    trigger={
                      <span className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground cursor-pointer">
                        <Lightbulb className="h-3.5 w-3.5 text-primary" />
                        Compuestos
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
                    className="h-8 gap-1.5 rounded-xl border-primary/35 text-xs text-primary hover:bg-accent"
                  >
                    <Grid3X3 className="h-3.5 w-3.5" />
                    Tabla Periódica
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
                  <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-accent/40 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 overflow-x-auto text-center sm:text-left">
                      <KatexMath
                        tex={`M\\left(${analysis.latex}\\right) = ${analysis.totalMassTex}\\,\\text{g/mol}`}
                        display
                        className="text-base font-semibold text-primary sm:text-lg"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full shrink-0 rounded-xl text-xs sm:w-auto"
                      onClick={() => {
                        setMolarMassInput(analysis.totalMass.toFixed(3));
                        setMolesOpen(true);
                      }}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5 text-primary" />
                      Usar en Moles
                    </Button>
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

              <div className="rounded-xl border border-border bg-muted/40 px-3 py-3 text-center text-primary">
                {convTex ? (
                  <KatexMath tex={convTex} display className="text-base font-semibold" />
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Completa 2 valores para calcular el tercero automáticamente.
                  </span>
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
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">
                    <KatexMath tex="P\;(\text{atm})" />
                  </label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={gasP}
                    onChange={(e) => setGasP(e.target.value)}
                    placeholder="?"
                    className="h-10 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">
                    <KatexMath tex="V\;(\text{L})" />
                  </label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={gasV}
                    onChange={(e) => setGasV(e.target.value)}
                    placeholder="Litros"
                    className="h-10 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">
                    <KatexMath tex="n\;(\text{mol})" />
                  </label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={gasN}
                    onChange={(e) => setGasN(e.target.value)}
                    placeholder="Moles"
                    className="h-10 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">
                    <KatexMath tex="T\;(\text{K})" />
                  </label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={gasT}
                    onChange={(e) => setGasT(e.target.value)}
                    placeholder="Kelvin"
                    className="h-10 font-mono"
                  />
                </div>
              </div>

              <Button className="w-full rounded-xl" onClick={solveIdealGas}>
                Despejar y Resolver
              </Button>

              {gasError && (
                <p className="text-xs font-medium text-red-500">{gasError}</p>
              )}

              {gasSolution && (
                <div className="space-y-1.5 rounded-xl border border-primary/25 bg-accent/40 p-3.5 text-center">
                  <div className="overflow-x-auto text-xs text-muted-foreground">
                    <KatexMath
                      tex={`${gasSolution.formulaTex} \\implies ${gasSolution.substitutionTex}`}
                      display
                    />
                  </div>
                  <div className="text-lg font-semibold text-primary">
                    <KatexMath tex={gasSolution.resultTex} display />
                  </div>
                </div>
              )}
            </div>
          </DisclosureAccordion>
        </div>
      )}

      <PeriodicTablePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        currentLatex={formulaLatex}
        mode="formula"
        onAppendLatex={(chunk) => setFormulaLatex((prev) => `${prev}${chunk}`)}
        onBackspace={() => setFormulaLatex((prev) => popLastToken(prev))}
      />
    </div>
  );
}
