import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Grid3X3,
  Lightbulb,
  ChevronDown,
  Scale,
} from 'lucide-react';
import { parseChemicalFormula } from './chemistryData';
import { PeriodicTablePicker } from './PeriodicTablePicker';
import { chemToLatex, latexToChemText } from '@/lib/mathFormat';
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

interface Frac {
  n: bigint;
  d: bigint;
}

function absBig(a: bigint): bigint {
  return a < 0n ? -a : a;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = absBig(a);
  let y = absBig(b);
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0n ? 1n : x;
}

function lcmBig(a: bigint, b: bigint): bigint {
  return absBig(a * b) / gcdBig(a, b);
}

function norm(n: bigint, d: bigint): Frac {
  if (n === 0n) return { n: 0n, d: 1n };
  const sign = d < 0n ? -1n : 1n;
  const g = gcdBig(n, d);
  return { n: (sign * n) / g, d: absBig(d) / g };
}

const fAdd = (a: Frac, b: Frac): Frac => norm(a.n * b.d + b.n * a.d, a.d * b.d);
const fSub = (a: Frac, b: Frac): Frac => norm(a.n * b.d - b.n * a.d, a.d * b.d);
const fMul = (a: Frac, b: Frac): Frac => norm(a.n * b.n, a.d * b.d);
const fDiv = (a: Frac, b: Frac): Frac => norm(a.n * b.d, a.d * b.n);

function balanceEquation(raw: string): {
  reactants: Array<{ formula: string; coeff: number }>;
  products: Array<{ formula: string; coeff: number }>;
  atomAudit: Array<{ element: string; left: number; right: number }>;
} {
  const arrowSplit = raw.split(/->|=>|→|=/);
  if (arrowSplit.length !== 2) {
    throw new Error('Usa "->" o "=" para separar reactivos y productos. Ej: Fe + O2 -> Fe2O3');
  }

  const rFormulas = arrowSplit[0]
    .split('+')
    .map((s) => s.trim().replace(/^\d+/, ''))
    .filter(Boolean);
  const pFormulas = arrowSplit[1]
    .split('+')
    .map((s) => s.trim().replace(/^\d+/, ''))
    .filter(Boolean);

  if (rFormulas.length === 0 || pFormulas.length === 0) {
    throw new Error('Ingresa al menos un reactivo y un producto.');
  }

  const allFormulas = [...rFormulas, ...pFormulas];
  const parsed = allFormulas.map((f) => parseChemicalFormula(f));
  const elements = Array.from(
    new Set(parsed.flatMap((m) => Object.keys(m)))
  ).sort();

  if (elements.length === 0) {
    throw new Error('No se reconocieron símbolos químicos válidos.');
  }

  const numRows = elements.length;
  const numCols = allFormulas.length;

  const mat: Frac[][] = elements.map((el) =>
    allFormulas.map((_, colIdx) => {
      const count = BigInt(parsed[colIdx][el] ?? 0);
      return norm(colIdx < rFormulas.length ? count : -count, 1n);
    })
  );

  let pivotRow = 0;
  const pivotCols: number[] = [];
  for (let col = 0; col < numCols && pivotRow < numRows; col++) {
    let sel = -1;
    for (let r = pivotRow; r < numRows; r++) {
      if (mat[r][col].n !== 0n) {
        sel = r;
        break;
      }
    }
    if (sel === -1) continue;
    [mat[pivotRow], mat[sel]] = [mat[sel], mat[pivotRow]];

    const piv = mat[pivotRow][col];
    for (let c = col; c < numCols; c++) {
      mat[pivotRow][c] = fDiv(mat[pivotRow][c], piv);
    }

    for (let r = 0; r < numRows; r++) {
      if (r !== pivotRow && mat[r][col].n !== 0n) {
        const factor = mat[r][col];
        for (let c = col; c < numCols; c++) {
          mat[r][c] = fSub(mat[r][c], fMul(factor, mat[pivotRow][c]));
        }
      }
    }

    pivotCols.push(col);
    pivotRow++;
  }

  const freeCols = Array.from({ length: numCols }, (_, i) => i).filter(
    (c) => !pivotCols.includes(c)
  );
  if (freeCols.length === 0) {
    throw new Error('La ecuación no tiene solución estequiométrica no trivial.');
  }

  const sol: Frac[] = Array.from({ length: numCols }, () => norm(0n, 1n));
  freeCols.forEach((fc) => {
    sol[fc] = norm(1n, 1n);
  });

  for (let i = pivotCols.length - 1; i >= 0; i--) {
    const pCol = pivotCols[i];
    let acc = norm(0n, 1n);
    for (const fc of freeCols) {
      acc = fAdd(acc, fMul(mat[i][fc], sol[fc]));
    }
    sol[pCol] = norm(-acc.n, acc.d);
  }

  const commonDen = sol.reduce((acc, f) => lcmBig(acc, f.d), 1n);
  let ints = sol.map((f) => (f.n * commonDen) / f.d);
  if (ints.every((v) => v < 0n)) ints = ints.map((v) => -v);

  if (ints.some((v) => v <= 0n)) {
    throw new Error('Verifica las fórmulas: todos los coeficientes deben ser positivos.');
  }

  const gAll = ints.reduce((acc, v) => gcdBig(acc, v), ints[0]);
  const coeffs = ints.map((v) => Number(v / gAll));

  const reactants = rFormulas.map((formula, i) => ({
    formula,
    coeff: coeffs[i],
  }));
  const products = pFormulas.map((formula, i) => ({
    formula,
    coeff: coeffs[rFormulas.length + i],
  }));

  const atomAudit = elements.map((el) => ({
    element: el,
    left: reactants.reduce(
      (sum, r, i) => sum + r.coeff * (parsed[i][el] ?? 0),
      0
    ),
    right: products.reduce(
      (sum, p, i) => sum + p.coeff * (parsed[rFormulas.length + i][el] ?? 0),
      0
    ),
  }));

  return { reactants, products, atomAudit };
}

const PRESETS = [
  {
    label: 'Oxidación del hierro',
    latex: '\\mathrm{Fe} + \\mathrm{O}_{2} \\rightarrow \\mathrm{Fe}_{2}\\mathrm{O}_{3}',
    tex: '\\mathrm{Fe} + \\mathrm{O_2} \\to \\mathrm{Fe_2O_3}',
  },
  {
    label: 'Combustión de propano',
    latex: '\\mathrm{C}_{3}\\mathrm{H}_{8} + \\mathrm{O}_{2} \\rightarrow \\mathrm{CO}_{2} + \\mathrm{H}_{2}\\mathrm{O}',
    tex: '\\mathrm{C_3H_8} + \\mathrm{O_2} \\to \\mathrm{CO_2} + \\mathrm{H_2O}',
  },
  {
    label: 'Desplazamiento simple',
    latex: '\\mathrm{Al} + \\mathrm{HCl} \\rightarrow \\mathrm{AlCl}_{3} + \\mathrm{H}_{2}',
    tex: '\\mathrm{Al} + \\mathrm{HCl} \\to \\mathrm{AlCl_3} + \\mathrm{H_2}',
  },
  {
    label: 'Redox permanganato',
    latex: '\\mathrm{KMnO}_{4} + \\mathrm{HCl} \\rightarrow \\mathrm{KCl} + \\mathrm{MnCl}_{2} + \\mathrm{H}_{2}\\mathrm{O} + \\mathrm{Cl}_{2}',
    tex: '\\mathrm{KMnO_4} + \\mathrm{HCl} \\to \\dots',
  },
];

export function BalancerTab() {
  const experienceLevel = useAppStore((s) => s.settings.experienceLevel);
  const [latex, setLatex] = useState(PRESETS[0].latex);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof balanceEquation> | null>(() => {
    try {
      return balanceEquation(latexToChemText(PRESETS[0].latex));
    } catch {
      return null;
    }
  });
  const [error, setError] = useState<string | null>(null);

  const runBalance = (latexOverride?: string) => {
    const rawChem = latexToChemText(latexOverride ?? latex);
    try {
      const balanced = balanceEquation(rawChem);
      setResult(balanced);
      setError(null);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'No se pudo balancear.');
    }
  };

  const balancedTex = result
    ? `${result.reactants
        .map((r) => `${r.coeff > 1 ? `\\mathbf{${r.coeff}}\\,` : ''}${chemToLatex(r.formula)}`)
        .join(' + ')} \\;\\longrightarrow\\; ${result.products
        .map((p) => `${p.coeff > 1 ? `\\mathbf{${p.coeff}}\\,` : ''}${chemToLatex(p.formula)}`)
        .join(' + ')}`
    : null;

  const popLastToken = (s: string) =>
    s
      .trimEnd()
      .replace(
        /(\\mathrm\{[^}]+\}|_\{[^}]+\}|\\rightarrow|\\cdot\s*|\\,|.)\s*$/,
        ''
      );

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:space-y-4 sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Reacción
            </span>

            <div className="flex items-center gap-1">
              <ActionMenu
                align="right"
                widthClass="w-72"
                triggerLabel="Reacciones de ejemplo"
                trigger={
                  <span className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground cursor-pointer">
                    <Lightbulb className="h-3.5 w-3.5 text-primary" />
                    Ejemplos
                    <ChevronDown className="h-3 w-3" />
                  </span>
                }
              >
                {(close) => (
                  <div className="space-y-0.5">
                    {PRESETS.map((p) => (
                      <ActionMenuItem
                        key={p.latex}
                        label={<KatexMath tex={p.tex} />}
                        hint={p.label}
                        onClick={() => {
                          setLatex(p.latex);
                          runBalance(p.latex);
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
            value={latex}
            onChange={setLatex}
            onSubmit={() => runBalance()}
            submitLabel="Balancear"
            preset="reaction"
            placeholder="Ej: Fe + O₂ → Fe₂O₃"
          />
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-start gap-2.5 rounded-[14px] border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && balancedTex && (
        <div className="space-y-3">
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  Ecuación balanceada
                </div>
                <CopyButton
                  text={`${result.reactants.map((r) => `${r.coeff > 1 ? r.coeff : ''}${r.formula}`).join(' + ')} -> ${result.products.map((p) => `${p.coeff > 1 ? p.coeff : ''}${p.formula}`).join(' + ')}`}
                  compact
                  label="Copiar ecuación balanceada"
                  toastMessage="Ecuación copiada"
                />
              </div>
              <div className="overflow-x-auto rounded-[12px] border border-border bg-muted/55 p-4 text-center">
                <KatexMath tex={balancedTex} display className="text-lg text-foreground sm:text-xl" />
              </div>
            </CardContent>
          </Card>

          <DisclosureAccordion
            key={`${experienceLevel}-${balancedTex}`}
            defaultOpen={experienceLevel === 'student'}
            title="Verificación de conservación de masa"
            subtitle="Conteo de átomos por lado (Ley de Lavoisier)"
            icon={<Scale className="h-4 w-4" />}
            badge={<Badge variant="secondary">{result.atomAudit.length} elementos</Badge>}
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {result.atomAudit.map((row) => (
                <div
                  key={row.element}
                  className="flex items-center justify-between rounded-xl border border-border bg-muted/25 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-foreground">
                    <KatexMath tex={`\\mathrm{${row.element}}`} />
                  </span>
                  <span className="text-primary">
                    <KatexMath tex={`${row.left} = ${row.right}`} />
                  </span>
                </div>
              ))}
            </div>
          </DisclosureAccordion>
        </div>
      )}

      <PeriodicTablePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        currentLatex={latex}
        mode="reaction"
        onAppendLatex={(chunk) => setLatex((prev) => `${prev}${chunk}`)}
        onBackspace={() => setLatex((prev) => popLastToken(prev))}
      />
    </div>
  );
}
