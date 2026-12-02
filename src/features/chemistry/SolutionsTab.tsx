import { useState, useMemo } from 'react';
import { Beaker, Droplets, TestTube2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatResultNumber, parseNumericOrMath } from '@/lib/mathFormat';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { CopyButton } from '@/components/ui/copy-button';
import { KatexMath } from '@/components/ui/katex-math';
import {
  ScientificMiniBar,
  SCIENTIFIC_NUM_KEYS,
} from '@/components/ui/scientific-mini-bar';
import { cn } from '@/lib/utils';

type SolutionTool = 'molarity' | 'dilution' | 'ph';
type MolarityField = 'M' | 'n' | 'V';
type DilutionField = 'C1' | 'V1' | 'C2' | 'V2';

export function SolutionsTab() {
  const { decimalPlaces, scientificNotation } = useAppStore((s) => s.settings);
  const [tool, setTool] = useState<SolutionTool>('molarity');

  // Molarity M = n / V
  const [molM, setMolM] = useState('');
  const [molN, setMolN] = useState('0.5');
  const [molV, setMolV] = useState('0.25');
  const [activeMolField, setActiveMolField] = useState<MolarityField>('n');

  // Dilution C1*V1 = C2*V2
  const [c1, setC1] = useState('2');
  const [v1, setV1] = useState('50');
  const [c2, setC2] = useState('0.5');
  const [v2, setV2] = useState('');

  // pH / pOH
  const [phVal, setPhVal] = useState(7);

  const fmt = (v: number) =>
    formatResultNumber(v, decimalPlaces, scientificNotation);

  const molTarget: MolarityField | null = useMemo(() => {
    const empty: MolarityField[] = [];
    if (!molM.trim()) empty.push('M');
    if (!molN.trim()) empty.push('n');
    if (!molV.trim()) empty.push('V');
    return empty.length === 1 ? empty[0] : null;
  }, [molM, molN, molV]);

  const dilTarget: DilutionField | null = useMemo(() => {
    const empty: DilutionField[] = [];
    if (!c1.trim()) empty.push('C1');
    if (!v1.trim()) empty.push('V1');
    if (!c2.trim()) empty.push('C2');
    if (!v2.trim()) empty.push('V2');
    return empty.length === 1 ? empty[0] : null;
  }, [c1, v1, c2, v2]);

  const molarityResult = useMemo(() => {
    const M = parseNumericOrMath(molM);
    const n = parseNumericOrMath(molN);
    const V = parseNumericOrMath(molV);
    const hasM = Number.isFinite(M);
    const hasN = Number.isFinite(n);
    const hasV = Number.isFinite(V) && V > 0;

    if (!molM.trim() && hasN && hasV) {
      const val = fmt(n / V);
      return { tex: `M = \\frac{${n}}{${V}} = ${val}\\,\\text{mol/L}`, copy: `${val} mol/L` };
    }
    if (hasM && !molN.trim() && hasV) {
      const val = fmt(M * V);
      return { tex: `n = ${M} \\cdot ${V} = ${val}\\,\\text{mol}`, copy: `${val} mol` };
    }
    if (hasM && hasN && !molV.trim() && M > 0) {
      const val = fmt(n / M);
      return { tex: `V = \\frac{${n}}{${M}} = ${val}\\,\\text{L}`, copy: `${val} L` };
    }
    return null;
  }, [molM, molN, molV, decimalPlaces, scientificNotation]);

  const dilutionResult = useMemo(() => {
    const a = c1.trim() ? parseNumericOrMath(c1) : null;
    const b = v1.trim() ? parseNumericOrMath(v1) : null;
    const c = c2.trim() ? parseNumericOrMath(c2) : null;
    const d = v2.trim() ? parseNumericOrMath(v2) : null;
    const nulls = [a, b, c, d].filter((x) => x === null).length;
    if (nulls !== 1) return null;

    if (a === null && b! > 0) {
      const val = fmt((c! * d!) / b!);
      return { tex: `C_1 = \\frac{${c} \\cdot ${d}}{${b}} = ${val}\\,\\text{M}`, copy: `${val} M` };
    }
    if (b === null && a! > 0) {
      const val = fmt((c! * d!) / a!);
      return { tex: `V_1 = \\frac{${c} \\cdot ${d}}{${a}} = ${val}\\,\\text{mL}`, copy: `${val} mL` };
    }
    if (c === null && d! > 0) {
      const val = fmt((a! * b!) / d!);
      return { tex: `C_2 = \\frac{${a} \\cdot ${b}}{${d}} = ${val}\\,\\text{M}`, copy: `${val} M` };
    }
    if (d === null && c! > 0) {
      const val = fmt((a! * b!) / c!);
      return { tex: `V_2 = \\frac{${a} \\cdot ${b}}{${c}} = ${val}\\,\\text{mL}`, copy: `${val} mL` };
    }
    return null;
  }, [c1, v1, c2, v2, decimalPlaces, scientificNotation]);

  const insertIntoActiveMolarity = (snippet: string) => {
    if (activeMolField === 'M') setMolM((p) => p + snippet);
    else if (activeMolField === 'n') setMolN((p) => p + snippet);
    else setMolV((p) => p + snippet);
  };

  const poh = Math.max(0, Math.min(14, 14 - phVal));
  const hConc = Math.pow(10, -phVal);
  const ohConc = Math.pow(10, -poh);
  const phState =
    phVal < 6.8
      ? { label: 'Ácido', badge: 'bg-[#ff3b30]/14 text-[#d70015] dark:bg-[#ff453a]/18 dark:text-[#ff6961]' }
      : phVal > 7.2
        ? { label: 'Básico (Alcalino)', badge: 'bg-[#0071e3]/14 text-[#0071e3] dark:bg-[#0a84ff]/18 dark:text-[#64d2ff]' }
        : { label: 'Neutro', badge: 'bg-[#34c759]/14 text-[#248a3d] dark:bg-[#30d158]/18 dark:text-[#30d158]' };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Focused Tool Selector */}
      <div className="grid grid-cols-3 gap-1 rounded-[14px] bg-muted/85 p-1 dark:bg-[#141416]">
        {(
          [
            { id: 'molarity', label: 'Molaridad', tex: 'M=\\frac{n}{V}', icon: Beaker },
            { id: 'dilution', label: 'Diluciones', tex: 'C_1V_1=C_2V_2', icon: Droplets },
            { id: 'ph', label: 'Escala pH', tex: '\\text{pH}+\\text{pOH}=14', icon: TestTube2 },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTool(item.id)}
              className={cn(
                'flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[10px] px-1.5 py-2 text-[11px] font-medium transition-all sm:px-2 sm:text-xs cursor-pointer',
                active
                  ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <span className="flex items-center gap-1.5">
                <Icon className={cn('h-3.5 w-3.5', active && 'text-primary')} />
                {item.label}
              </span>
              <span className="hidden text-[10px] text-primary sm:inline">
                <KatexMath tex={item.tex} />
              </span>
            </button>
          );
        })}
      </div>

      {/* 1. Molarity */}
      {tool === 'molarity' && (
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-6">
            <div className="text-center">
              <KatexMath tex="M = \frac{n}{V}" display className="text-lg" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  { id: 'M', tex: 'M\\;(\\text{mol/L})', val: molM, set: setMolM },
                  { id: 'n', tex: 'n\\;(\\text{mol})', val: molN, set: setMolN },
                  { id: 'V', tex: 'V\\;(\\text{L})', val: molV, set: setMolV },
                ] as const
              ).map((f) => {
                const isTarget = molTarget === f.id;
                return (
                  <div key={f.id} className="space-y-1.5">
                    <label className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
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
                      onFocus={() => setActiveMolField(f.id)}
                      onChange={(e) => f.set(e.target.value)}
                      placeholder={isTarget ? 'Se despeja' : '?'}
                      className={cn(
                        'h-11 font-mono',
                        isTarget && 'border-dashed border-primary/60 bg-primary/[0.05]'
                      )}
                    />
                  </div>
                );
              })}
            </div>

            <ScientificMiniBar
              label={`Símbolos rápidos (en ${activeMolField})`}
              keys={SCIENTIFIC_NUM_KEYS.slice(0, 6)}
              onInsert={insertIntoActiveMolarity}
            />

            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-muted/55 p-4 text-foreground">
              <div className="min-w-0 flex-1 overflow-x-auto text-center">
                {molarityResult ? (
                  <KatexMath tex={molarityResult.tex} display className="text-lg font-semibold" />
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Deja exactamente 1 campo vacío para despejarlo.
                  </span>
                )}
              </div>
              {molarityResult && (
                <CopyButton text={molarityResult.copy} compact label="Copiar molaridad" />
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 2. Dilutions */}
      {tool === 'dilution' && (
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-6">
            <div className="text-center">
              <KatexMath tex="C_1 \cdot V_1 = C_2 \cdot V_2" display className="text-lg" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'C1', tex: 'C_1\\;(\\text{M})', val: c1, set: setC1 },
                  { id: 'V1', tex: 'V_1\\;(\\text{mL})', val: v1, set: setV1 },
                  { id: 'C2', tex: 'C_2\\;(\\text{M})', val: c2, set: setC2 },
                  { id: 'V2', tex: 'V_2\\;(\\text{mL})', val: v2, set: setV2 },
                ] as const
              ).map((f) => {
                const isTarget = dilTarget === f.id;
                return (
                  <div key={f.id} className="space-y-1.5">
                    <label className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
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
                      placeholder={isTarget ? 'Se despeja' : '?'}
                      className={cn(
                        'h-11 font-mono',
                        isTarget && 'border-dashed border-primary/60 bg-primary/[0.05]'
                      )}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-muted/55 p-4 text-foreground">
              <div className="min-w-0 flex-1 overflow-x-auto text-center">
                {dilutionResult ? (
                  <KatexMath tex={dilutionResult.tex} display className="text-lg font-semibold" />
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Deja 1 variable vacía para despejarla automáticamente.
                  </span>
                )}
              </div>
              {dilutionResult && (
                <CopyButton text={dilutionResult.copy} compact label="Copiar resultado de dilución" />
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. pH / pOH Scale */}
      {tool === 'ph' && (
        <Card>
          <CardContent className="space-y-5 p-4 sm:p-6">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-foreground">
                  <KatexMath tex={`\\text{pH} = ${phVal.toFixed(1)}`} />
                </span>
                <span
                  className={cn(
                    'rounded-full px-3 py-0.5 text-xs font-semibold',
                    phState.badge
                  )}
                >
                  {phState.label}
                </span>
              </div>

              <div
                className="h-3 w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #ff3b30 0%, #ff9500 20%, #ffcc00 38%, #34c759 50%, #32ade6 65%, #007aff 82%, #5856d6 100%)',
                }}
              />

              <input
                type="range"
                min={0}
                max={14}
                step={0.1}
                value={phVal}
                onChange={(e) => setPhVal(parseFloat(e.target.value))}
                aria-label="Selector de pH"
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[12px] border border-border bg-muted/40 p-3 text-center">
                <div className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">
                  pOH
                </div>
                <KatexMath tex={`\\text{pOH} = ${poh.toFixed(1)}`} className="text-base font-semibold text-foreground" />
              </div>
              <div className="rounded-[12px] border border-border bg-muted/40 p-3 text-center">
                <div className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">
                  Concentración H⁺
                </div>
                <KatexMath
                  tex={`[\\text{H}^+] = ${hConc.toExponential(1).replace('e', ' \\times 10^{')}}`}
                  className="text-sm font-semibold text-foreground"
                />
              </div>
              <div className="col-span-2 rounded-[12px] border border-border bg-muted/40 p-3 text-center">
                <div className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">
                  Concentración OH⁻
                </div>
                <KatexMath
                  tex={`[\\text{OH}^-] = ${ohConc.toExponential(1).replace('e', ' \\times 10^{')}}`}
                  className="text-sm font-semibold text-foreground"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
