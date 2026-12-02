import { useState, useMemo } from 'react';
import {
  Sparkles,
  Calculator,
  AlertCircle,
  RotateCcw,
  Atom,
  ArrowLeftRight,
  BookMarked,
  LayoutGrid,
  Search,
  ListOrdered,
  Lightbulb,
  ChevronDown,
  Info,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  PHYSICS_FORMULAS,
  parsePhysicsProblem,
  type PhysicsFormula,
} from './physicsData';
import { UnitConverterTab } from './UnitConverterTab';
import { ConstantsTab } from './ConstantsTab';
import { useAppStore } from '@/store/useAppStore';
import {
  formatResultNumber,
  parseNumericOrMath,
  unitToLatex,
} from '@/lib/mathFormat';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/ui/copy-button';
import { KatexMath } from '@/components/ui/katex-math';
import {
  ScientificMiniBar,
  SCIENTIFIC_NUM_KEYS,
  PHYSICS_UNIT_KEYS,
} from '@/components/ui/scientific-mini-bar';
import {
  ActionMenu,
  ActionMenuItem,
  ContentModal,
  DisclosureAccordion,
} from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

type PhysicsSubTab = 'formulas' | 'units' | 'constants';

const VAR_TEX: Record<string, string> = {
  KE: 'E_k',
  PE: 'E_p',
  rho: '\\rho',
  lambda: '\\lambda',
  dT: '\\Delta T',
  m1: 'm_1',
  m2: 'm_2',
  q1: 'q_1',
  q2: 'q_2',
};

function varSymbolTex(key: string): string {
  return VAR_TEX[key] ?? key;
}

const NLP_EXAMPLES = [
  {
    label: 'MRUV',
    tex: 'u=0,\\; a=4\\,\\text{m/s}^2,\\; t=10\\,\\text{s}',
    text: 'Un auto parte del reposo y acelera a 4 m/s² durante 10 segundos, calcula la velocidad final',
  },
  {
    label: 'Newton',
    tex: 'm=12\\,\\text{kg},\\; a=3.5\\,\\text{m/s}^2',
    text: 'Un bloque de 12 kg acelera a 3.5 m/s², calcula la fuerza',
  },
  {
    label: 'Ley de Ohm',
    tex: 'V=24\\,\\text{V},\\; R=6\\,\\Omega',
    text: 'Un circuito tiene 24 voltios y 6 ohmios, calcula la corriente',
  },
];

interface PhysicsSolution {
  targetSymbolTex: string;
  targetLabel: string;
  unitTex: string;
  valueTex: string;
  formulaTex: string;
  substitutionTex: string;
}

export function PhysicsView() {
  const { decimalPlaces, scientificNotation, experienceLevel } = useAppStore(
    (s) => s.settings
  );

  const [subTab, setSubTab] = useState<PhysicsSubTab>('formulas');
  const [nlpText, setNlpText] = useState('');
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [magicOpen, setMagicOpen] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [formulaIdx, setFormulaIdx] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [activeVarKey, setActiveVarKey] = useState<string>('u');
  const [solution, setSolution] = useState<PhysicsSolution | null>(null);
  const [error, setError] = useState<string | null>(null);

  const formula: PhysicsFormula = PHYSICS_FORMULAS[formulaIdx];

  const categories = useMemo(
    () => ['Todas', ...new Set(PHYSICS_FORMULAS.map((f) => f.category))],
    []
  );

  const visibleFormulas = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return PHYSICS_FORMULAS.map((f, idx) => ({ f, idx })).filter(({ f }) => {
      if (selectedCategory !== 'Todas' && f.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.studentHint.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, catalogQuery]);

  const solveWith = (f: PhysicsFormula, rawValues: Record<string, string>) => {
    const numeric: Record<string, number> = {};
    const missing: string[] = [];

    for (const v of f.vars) {
      const str = rawValues[v.key]?.trim();
      if (!str) {
        if (
          v.defaultVal !== undefined &&
          f.vars.filter((x) => !rawValues[x.key]?.trim()).length > 1
        ) {
          numeric[v.key] = v.defaultVal;
        } else {
          missing.push(v.key);
        }
      } else {
        const parsed = parseNumericOrMath(str);
        if (Number.isNaN(parsed)) {
          setError(`El valor de "${v.label}" no es una expresión numérica válida.`);
          setSolution(null);
          return;
        }
        numeric[v.key] = parsed;
      }
    }

    if (missing.length !== 1) {
      setError('Deja exactamente UNA variable vacía para despejarla.');
      setSolution(null);
      return;
    }

    const targetKey = missing[0];
    const solver = f.solve[targetKey];
    if (!solver) {
      setError(`No hay despeje directo configurado para "${targetKey}".`);
      setSolution(null);
      return;
    }

    const val = solver.calc(numeric);
    if (!Number.isFinite(val)) {
      setError(
        'El cálculo produjo un resultado indefinido (revisa divisiones entre 0 o raíces negativas).'
      );
      setSolution(null);
      return;
    }

    const meta = f.vars.find((v) => v.key === targetKey)!;
    const subParts = Object.entries(numeric)
      .map(([k, v]) => {
        const vm = f.vars.find((x) => x.key === k);
        const uTex = vm?.unit ? `\\,${unitToLatex(vm.unit)}` : '';
        return `${varSymbolTex(k)} = ${v}${uTex}`;
      })
      .join(',\\quad ');

    setError(null);
    setSolution({
      targetSymbolTex: varSymbolTex(targetKey),
      targetLabel: meta.label,
      unitTex: unitToLatex(meta.unit),
      valueTex: formatResultNumber(val, decimalPlaces, scientificNotation),
      formulaTex: solver.tex,
      substitutionTex: subParts,
    });
  };

  const handleMagicParse = (overrideText?: string) => {
    const source = overrideText ?? nlpText;
    const parsed = parsePhysicsProblem(source);
    if (!parsed) {
      setError(
        'No se detectó una fórmula compatible con los datos del texto. Incluye unidades claras (ej: 4 m/s², 10 s).'
      );
      setSolution(null);
      return;
    }

    const f = PHYSICS_FORMULAS[parsed.formulaIdx];
    const nextVals: Record<string, string> = {};
    for (const v of f.vars) {
      if (v.key !== parsed.target && parsed.extracted[v.key] !== undefined) {
        nextVals[v.key] = String(parsed.extracted[v.key]);
      } else {
        nextVals[v.key] = '';
      }
    }

    setSelectedCategory('Todas');
    setFormulaIdx(parsed.formulaIdx);
    setValues(nextVals);
    solveWith(f, nextVals);
    setMagicOpen(false);
    toast.success(`Fórmula detectada: ${f.name}`);
  };

  return (
    <div className="animate-section-in space-y-5">
      {/* Sub-navigation */}
      <div className="no-scrollbar scroll-fade-x inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-muted/60 p-1">
        {(
          [
            { id: 'formulas', label: 'Fórmulas y Despejes', icon: Atom },
            { id: 'units', label: 'Conversor de Unidades', icon: ArrowLeftRight },
            { id: 'constants', label: 'Constantes Universales', icon: BookMarked },
          ] as const
        ).map((t) => {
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

      {subTab === 'units' && <UnitConverterTab />}
      {subTab === 'constants' && <ConstantsTab />}

      {subTab === 'formulas' && (
        <div className="mx-auto max-w-3xl space-y-4">
          {/* Top Action Bar: Formula Picker Modal + Magic Reader Modal */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCatalogOpen(true)}
              className="h-9 gap-2 text-xs font-semibold text-foreground"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-primary" />
              <span>Cambiar fórmula</span>
              <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                {PHYSICS_FORMULAS.length}
              </Badge>
            </Button>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMagicOpen(true)}
                className="h-9 gap-1.5 text-xs font-semibold text-foreground"
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Lector de problemas
              </Button>

              <ActionMenu
                align="right"
                widthClass="w-72"
                triggerLabel="Explicación de la fórmula actual"
                trigger={
                  <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl" title="¿Qué calcula esta fórmula?">
                    <Info className="h-4 w-4 text-primary" />
                  </Button>
                }
              >
                {() => (
                  <div className="space-y-1.5 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {formula.name}
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        {formula.category}
                      </Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {formula.studentHint}
                    </p>
                  </div>
                )}
              </ActionMenu>
            </div>
          </div>

          {/* Primary Typing Stage: Active Formula Solver */}
          <Card>
            <CardContent className="space-y-5 p-4 sm:p-6">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-muted/35 px-4 py-3.5 text-center">
                <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">
                    {formula.category}
                  </Badge>
                  <span className="text-xs font-semibold text-foreground">
                    {formula.name}
                  </span>
                </div>
                <KatexMath tex={formula.formulaTex} display className="text-xl" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {(() => {
                  const emptyKeys = formula.vars
                    .filter((item) => !values[item.key]?.trim())
                    .map((item) => item.key);
                  const detectedTarget =
                    emptyKeys.length === 1 ? emptyKeys[0] : null;
                  return formula.vars.map((v) => {
                    const isTarget = detectedTarget === v.key;
                    return (
                      <div key={v.key} className="space-y-1.5">
                        <label className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate">{v.label}</span>
                            <span className="shrink-0 text-foreground">
                              <KatexMath tex={`(${varSymbolTex(v.key)})`} />
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            {isTarget && (
                              <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                Incógnita
                              </span>
                            )}
                            {v.unit && (
                              <span className="text-primary">
                                <KatexMath tex={unitToLatex(v.unit)} />
                              </span>
                            )}
                          </span>
                        </label>
                        <Input
                          type="text"
                          inputMode="decimal"
                          value={values[v.key] ?? ''}
                          onFocus={() => setActiveVarKey(v.key)}
                          onChange={(e) =>
                            setValues((prev) => ({
                              ...prev,
                              [v.key]: e.target.value,
                            }))
                          }
                          placeholder={
                            isTarget
                              ? 'Se despejará automáticamente'
                              : v.defaultVal !== undefined
                                ? `Por defecto: ${v.defaultVal}`
                                : 'Ej: 12.5, 1/2, 3*10^8'
                          }
                          className={cn(
                            'h-11 font-mono text-sm',
                            isTarget
                              ? 'border-dashed border-primary/60 bg-primary/[0.05] placeholder:text-primary/70'
                              : activeVarKey === v.key
                                ? 'border-primary/50'
                                : ''
                          )}
                        />
                      </div>
                    );
                  });
                })()}
              </div>

              <ScientificMiniBar
                label={`Símbolos en ${formula.vars.some((v) => v.key === activeVarKey) ? activeVarKey : formula.vars[0].key}`}
                keys={SCIENTIFIC_NUM_KEYS}
                onInsert={(snippet) => {
                  const targetKey = formula.vars.some((v) => v.key === activeVarKey)
                    ? activeVarKey
                    : formula.vars[0].key;
                  setValues((prev) => ({
                    ...prev,
                    [targetKey]: (prev[targetKey] ?? '') + snippet,
                  }));
                }}
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  className="h-11 flex-1"
                  onClick={() => solveWith(formula, values)}
                >
                  <Calculator className="h-4 w-4" />
                  Despejar y Calcular
                </Button>
                <Button
                  variant="outline"
                  className="h-11 gap-1.5"
                  onClick={() => {
                    const sampleVals: Record<string, string> = {};
                    formula.vars.forEach((v, idx) => {
                      if (idx === 0) return; // Leave first var as unknown
                      sampleVals[v.key] = String(
                        v.defaultVal !== undefined ? v.defaultVal : (idx * 3 + 2)
                      );
                    });
                    setValues(sampleVals);
                    solveWith(formula, sampleVals);
                  }}
                  title="Rellenar datos de ejemplo y resolver"
                >
                  <Lightbulb className="h-4 w-4 text-primary" />
                  <span className="hidden sm:inline">Probar ejemplo</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    setValues({});
                    setSolution(null);
                    setError(null);
                  }}
                  aria-label="Limpiar campos"
                  title="Limpiar campos"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {error && (
            <div className="flex items-start gap-2.5 rounded-[14px] border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {solution && (
            <div className="space-y-3">
              <Card>
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <span>{formula.name}</span>
                      <span>→</span>
                      <span className="text-foreground">{solution.targetLabel}</span>
                    </div>
                    <CopyButton
                      text={`${solution.valueTex}${solution.unitTex ? ` ${solution.unitTex.replace(/\\text\{([^}]+)\}/g, '$1')}` : ''}`}
                      compact
                      label="Copiar resultado físico"
                    />
                  </div>
                  <div className="overflow-x-auto rounded-[12px] border border-border bg-muted/55 py-3 text-center text-foreground">
                    <KatexMath
                      tex={`${solution.targetSymbolTex} = ${solution.valueTex}${solution.unitTex ? `\\,${solution.unitTex}` : ''}`}
                      display
                      className="text-2xl font-semibold"
                    />
                  </div>
                </CardContent>
              </Card>

              <DisclosureAccordion
                key={`${experienceLevel}-${solution.valueTex}`}
                defaultOpen={experienceLevel === 'student'}
                title="Ver despeje y sustitución"
                icon={<ListOrdered className="h-4 w-4" />}
              >
                <div className="space-y-3 text-center">
                  <div>
                    <div className="mb-1 text-[11px] font-medium text-muted-foreground">
                      Fórmula despejada
                    </div>
                    <div className="overflow-x-auto rounded-xl bg-muted/40 py-2">
                      <KatexMath tex={solution.formulaTex} display className="text-lg" />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 text-[11px] font-medium text-muted-foreground">
                      Datos sustituidos
                    </div>
                    <div className="overflow-x-auto rounded-xl bg-muted/40 py-2 text-xs text-muted-foreground">
                      <KatexMath tex={solution.substitutionTex} display />
                    </div>
                  </div>
                </div>
              </DisclosureAccordion>
            </div>
          )}

          {/* Formula Catalog Modal (16 formulas cleanly organized) */}
          <ContentModal
            open={catalogOpen}
            onClose={() => setCatalogOpen(false)}
            title="Catálogo de fórmulas de Física"
            subtitle={`${visibleFormulas.length} de ${PHYSICS_FORMULAS.length} fórmulas disponibles`}
            icon={<LayoutGrid className="h-4 w-4" />}
            maxWidthClass="max-w-3xl"
          >
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={catalogQuery}
                  onChange={(e) => setCatalogQuery(e.target.value)}
                  placeholder="Buscar por nombre o disciplina (ej: Ohm, cinemática, energía)..."
                  className="pl-10"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                      selectedCategory === cat
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {visibleFormulas.map(({ f, idx }) => {
                  const active = idx === formulaIdx;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setFormulaIdx(idx);
                        setValues({});
                        setSolution(null);
                        setError(null);
                        setCatalogOpen(false);
                      }}
                      className={cn(
                        'flex flex-col items-start gap-2 rounded-[14px] border p-3.5 text-left transition-colors cursor-pointer',
                        active
                          ? 'border-primary bg-muted/65 ring-1 ring-primary/30'
                          : 'border-border bg-card hover:bg-muted/40'
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          {f.name}
                        </span>
                        <Badge variant="secondary" className="shrink-0 text-[10px]">
                          {f.category}
                        </Badge>
                      </div>
                      <div className="w-full overflow-x-auto rounded-lg bg-muted/50 px-2.5 py-2 text-center">
                        <KatexMath tex={f.formulaTex} className="text-sm text-foreground" />
                      </div>
                      <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                        {f.studentHint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </ContentModal>

          {/* Magic Problem Reader Modal */}
          <ContentModal
            open={magicOpen}
            onClose={() => setMagicOpen(false)}
            title="Lector mágico de problemas"
            subtitle="Pega un enunciado con unidades para detectar la fórmula y despejar automáticamente"
            icon={<Sparkles className="h-4 w-4" />}
            maxWidthClass="max-w-xl"
          >
            <div className="space-y-4">
              <textarea
                rows={4}
                value={nlpText}
                onChange={(e) => setNlpText(e.target.value)}
                placeholder="Ej: Un auto parte del reposo y acelera a 4 m/s² durante 10 segundos, calcula la velocidad final"
                className="w-full rounded-[12px] border border-border bg-card p-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/25"
              />

              <ScientificMiniBar
                label="Unidades rápidas"
                keys={PHYSICS_UNIT_KEYS}
                onInsert={(snippet) => setNlpText((prev) => prev + snippet)}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <ActionMenu
                  align="left"
                  direction="up"
                  widthClass="w-72"
                  triggerLabel="Ejemplos de enunciados"
                  trigger={
                    <span className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 text-xs font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground cursor-pointer">
                      <Lightbulb className="h-3.5 w-3.5 text-primary" />
                      Ejemplos
                      <ChevronDown className="h-3 w-3" />
                    </span>
                  }
                >
                  {(close) => (
                    <div className="space-y-0.5">
                      {NLP_EXAMPLES.map((ex) => (
                        <ActionMenuItem
                          key={ex.label}
                          label={<KatexMath tex={ex.tex} />}
                          hint={ex.label}
                          onClick={() => {
                            setNlpText(ex.text);
                            close();
                            handleMagicParse(ex.text);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </ActionMenu>

                <Button onClick={() => handleMagicParse()}>
                  <Sparkles className="h-4 w-4" />
                  Autocompletar y Resolver
                </Button>
              </div>
            </div>
          </ContentModal>
        </div>
      )}
    </div>
  );
}
