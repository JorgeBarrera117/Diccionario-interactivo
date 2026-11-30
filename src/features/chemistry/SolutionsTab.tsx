import { useState, useMemo } from 'react';
import { Beaker, Droplets, TestTube2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatResultNumber, parseNumericOrMath } from '@/lib/mathFormat';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { KatexMath } from '@/components/ui/katex-math';
import {
  ScientificMiniBar,
  SCIENTIFIC_NUM_KEYS,
} from '@/components/ui/scientific-mini-bar';
import { cn } from '@/lib/utils';

type SolutionTool = 'molarity' | 'dilution' | 'ph';

export function SolutionsTab() {
  const { decimalPlaces, scientificNotation } = useAppStore((s) => s.settings);
  const [tool, setTool] = useState<SolutionTool>('molarity');

  // Molarity M = n / V
  const [molM, setMolM] = useState('');
  const [molN, setMolN] = useState('0.5');
  const [molV, setMolV] = useState('0.25');

  // Dilution C1*V1 = C2*V2
  const [c1, setC1] = useState('2');
  const [v1, setV1] = useState('50');
  const [c2, setC2] = useState('0.5');
  const [v2, setV2] = useState('');

  // pH / pOH
  const [phVal, setPhVal] = useState(7);

  const fmt = (v: number) =>
    formatResultNumber(v, decimalPlaces, scientificNotation);

  const molarityTex = useMemo(() => {
    const M = parseNumericOrMath(molM);
    const n = parseNumericOrMath(molN);
    const V = parseNumericOrMath(molV);
    const hasM = Number.isFinite(M);
    const hasN = Number.isFinite(n);
    const hasV = Number.isFinite(V) && V > 0;

    if (!hasM && hasN && hasV) {
      return `M = \\frac{${n}}{${V}} = ${fmt(n / V)}\\,\\text{mol/L}`;
    }
    if (hasM && !hasN && hasV) {
      return `n = ${M} \\cdot ${V} = ${fmt(M * V)}\\,\\text{mol}`;
    }
    if (hasM && hasN && !molV.trim() && M > 0) {
      return `V = \\frac{${n}}{${M}} = ${fmt(n / M)}\\,\\text{L}`;
    }
    return null;
  }, [molM, molN, molV, decimalPlaces, scientificNotation]);

  const dilutionTex = useMemo(() => {
    const a = c1.trim() ? parseNumericOrMath(c1) : null;
    const b = v1.trim() ? parseNumericOrMath(v1) : null;
    const c = c2.trim() ? parseNumericOrMath(c2) : null;
    const d = v2.trim() ? parseNumericOrMath(v2) : null;
    const nulls = [a, b, c, d].filter((x) => x === null).length;
    if (nulls !== 1) return null;

    if (a === null && b! > 0)
      return `C_1 = \\frac{${c} \\cdot ${d}}{${b}} = ${fmt((c! * d!) / b!)}\\,\\text{M}`;
    if (b === null && a! > 0)
      return `V_1 = \\frac{${c} \\cdot ${d}}{${a}} = ${fmt((c! * d!) / a!)}\\,\\text{mL}`;
    if (c === null && d! > 0)
      return `C_2 = \\frac{${a} \\cdot ${b}}{${d}} = ${fmt((a! * b!) / d!)}\\,\\text{M}`;
    if (d === null && c! > 0)
      return `V_2 = \\frac{${a} \\cdot ${b}}{${c}} = ${fmt((a! * b!) / c!)}\\,\\text{mL}`;
    return null;
  }, [c1, v1, c2, v2, decimalPlaces, scientificNotation]);

  const poh = Math.max(0, Math.min(14, 14 - phVal));
  const hConc = Math.pow(10, -phVal);
  const ohConc = Math.pow(10, -poh);
  const phLabel =
    phVal < 6.8 ? 'Ácido' : phVal > 7.2 ? 'Básico (Alcalino)' : 'Neutro';

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Focused Tool Selector */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-border bg-muted/50 p-1">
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
                'flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-2 text-[11px] font-medium transition-all sm:px-2 sm:text-xs cursor-pointer',
                active
                  ? 'bg-card text-foreground shadow-2xs ring-1 ring-border'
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
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  <KatexMath tex="M\;(\text{mol/L})" />
                </label>
                <Input
                  type="text"
                  value={molM}
                  onChange={(e) => setMolM(e.target.value)}
                  placeholder="?"
                  className="h-11 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  <KatexMath tex="n\;(\text{mol})" />
                </label>
                <Input
                  type="text"
                  value={molN}
                  onChange={(e) => setMolN(e.target.value)}
                  placeholder="?"
                  className="h-11 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  <KatexMath tex="V\;(\text{L})" />
                </label>
                <Input
                  type="text"
                  value={molV}
                  onChange={(e) => setMolV(e.target.value)}
                  placeholder="?"
                  className="h-11 font-mono"
                />
              </div>
            </div>

            <ScientificMiniBar
              label="Símbolos rápidos (en n)"
              keys={SCIENTIFIC_NUM_KEYS.slice(0, 6)}
              onInsert={(snippet) => setMolN((prev) => prev + snippet)}
            />

            <div className="rounded-[14px] border border-border bg-muted/55 p-4 text-center text-foreground">
              {molarityTex ? (
                <KatexMath tex={molarityTex} display className="text-lg font-semibold" />
              ) : (
                <span className="text-xs text-muted-foreground">
                  Deja exactamente 1 campo vacío para despejarlo.
                </span>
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
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  <KatexMath tex="C_1\;(\text{M})" />
                </label>
                <Input
                  type="text"
                  value={c1}
                  onChange={(e) => setC1(e.target.value)}
                  placeholder="?"
                  className="h-11 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  <KatexMath tex="V_1\;(\text{mL})" />
                </label>
                <Input
                  type="text"
                  value={v1}
                  onChange={(e) => setV1(e.target.value)}
                  placeholder="?"
                  className="h-11 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  <KatexMath tex="C_2\;(\text{M})" />
                </label>
                <Input
                  type="text"
                  value={c2}
                  onChange={(e) => setC2(e.target.value)}
                  placeholder="?"
                  className="h-11 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  <KatexMath tex="V_2\;(\text{mL})" />
                </label>
                <Input
                  type="text"
                  value={v2}
                  onChange={(e) => setV2(e.target.value)}
                  placeholder="Vacío para calcular"
                  className="h-11 font-mono"
                />
              </div>
            </div>

            <div className="rounded-[14px] border border-border bg-muted/55 p-4 text-center text-foreground">
              {dilutionTex ? (
                <KatexMath tex={dilutionTex} display className="text-lg font-semibold" />
              ) : (
                <span className="text-xs text-muted-foreground">
                  Deja 1 variable vacía para despejarla automáticamente.
                </span>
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
                <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-semibold text-accent-foreground">
                  {phLabel}
                </span>
              </div>

              <div
                className="h-3 w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #ef4444 0%, #f97316 20%, #eab308 38%, #22c55e 50%, #06b6d4 65%, #3b82f6 82%, #7c3aed 100%)',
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
              <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                <div className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">
                  pOH
                </div>
                <KatexMath tex={`\\text{pOH} = ${poh.toFixed(1)}`} className="text-base font-semibold text-primary" />
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                <div className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">
                  Concentración H⁺
                </div>
                <KatexMath
                  tex={`[\\text{H}^+] = ${formatResultNumber(hConc, 2, true)}\\,\\text{M}`}
                  className="text-xs font-semibold text-foreground"
                />
              </div>
              <div className="col-span-2 rounded-xl border border-border bg-muted/30 p-3 text-center">
                <div className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">
                  Concentración OH⁻
                </div>
                <KatexMath
                  tex={`[\\text{OH}^-] = ${formatResultNumber(ohConc, 2, true)}\\,\\text{M}`}
                  className="text-xs font-semibold text-foreground"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
