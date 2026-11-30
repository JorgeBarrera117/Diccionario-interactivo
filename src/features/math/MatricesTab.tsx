import { useState } from 'react';
import * as math from 'mathjs';
import { AlertCircle, ChevronDown, Info, RotateCcw } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatResultNumber, parseNumericOrMath } from '@/lib/mathFormat';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { KatexMath } from '@/components/ui/katex-math';
import {
  ScientificMiniBar,
  SCIENTIFIC_NUM_KEYS,
} from '@/components/ui/scientific-mini-bar';
import {
  ActionMenu,
  ActionMenuItem,
  DisclosureAccordion,
} from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

type MatOp = 'add' | 'sub' | 'mul' | 'det' | 'trans' | 'inv' | 'trace';

const OPS: Array<{ id: MatOp; tex: string; label: string; needsB: boolean }> = [
  { id: 'add', tex: 'A + B', label: 'Suma', needsB: true },
  { id: 'sub', tex: 'A - B', label: 'Resta', needsB: true },
  { id: 'mul', tex: 'A \\times B', label: 'Producto', needsB: true },
  { id: 'det', tex: '\\det(A)', label: 'Determinante', needsB: false },
  { id: 'trans', tex: 'A^\\mathsf{T}', label: 'Transpuesta', needsB: false },
  { id: 'inv', tex: 'A^{-1}', label: 'Inversa', needsB: false },
  { id: 'trace', tex: '\\operatorname{tr}(A)', label: 'Traza', needsB: false },
];

function makeGrid(size: number, fill: number[][]): string[][] {
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => String(fill[r]?.[c] ?? (r === c ? 1 : 0)))
  );
}

function toNumeric(grid: string[][]): number[][] {
  return grid.map((row) =>
    row.map((v) => {
      const n = parseNumericOrMath(v);
      return Number.isNaN(n) ? 0 : n;
    })
  );
}

function matrixToLatex(m: number[][], decimals: number, sci: boolean): string {
  const rows = m
    .map((row) =>
      row.map((v) => formatResultNumber(v, decimals, sci)).join(' & ')
    )
    .join(' \\\\ ');
  return `\\begin{pmatrix} ${rows} \\end{pmatrix}`;
}

export function MatricesTab() {
  const { decimalPlaces, scientificNotation, experienceLevel } = useAppStore(
    (s) => s.settings
  );

  const [size, setSize] = useState<2 | 3>(2);
  const [matA, setMatA] = useState<string[][]>(() =>
    makeGrid(2, [
      [2, 1],
      [5, 3],
    ])
  );
  const [matB, setMatB] = useState<string[][]>(() =>
    makeGrid(2, [
      [1, 4],
      [0, 2],
    ])
  );
  const [op, setOp] = useState<MatOp>('mul');
  const [focusedCell, setFocusedCell] = useState<{
    mat: 'A' | 'B';
    r: number;
    c: number;
  }>({ mat: 'A', r: 0, c: 0 });

  const insertIntoFocused = (snippet: string) => {
    const setter = focusedCell.mat === 'A' ? setMatA : setMatB;
    setter((prev) =>
      prev.map((row, ri) =>
        ri === focusedCell.r
          ? row.map((cell, ci) =>
              ci === focusedCell.c ? cell + snippet : cell
            )
          : row
      )
    );
  };

  const changeSize = (next: 2 | 3) => {
    setSize(next);
    if (next === 2) {
      setMatA(makeGrid(2, [[2, 1], [5, 3]]));
      setMatB(makeGrid(2, [[1, 4], [0, 2]]));
    } else {
      setMatA(makeGrid(3, [[2, 0, 1], [3, 1, 0], [1, 2, 1]]));
      setMatB(makeGrid(3, [[1, 0, 2], [0, 1, 1], [2, 1, 0]]));
    }
  };

  const updateCell = (
    setter: React.Dispatch<React.SetStateAction<string[][]>>,
    r: number,
    c: number,
    val: string
  ) => {
    setter((prev) =>
      prev.map((row, ri) =>
        ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row
      )
    );
  };

  const A = toNumeric(matA);
  const B = toNumeric(matB);
  const aTex = matrixToLatex(A, decimalPlaces, scientificNotation);
  const bTex = matrixToLatex(B, decimalPlaces, scientificNotation);
  const activeOp = OPS.find((o) => o.id === op) ?? OPS[0];

  let resultTex: string | null = null;
  let explanation = '';
  let error: string | null = null;

  try {
    if (op === 'add') {
      const res = math.add(A, B) as number[][];
      resultTex = `${aTex} + ${bTex} = ${matrixToLatex(res, decimalPlaces, scientificNotation)}`;
      explanation = 'Se suma cada entrada en la misma posición (i, j) de A y B.';
    } else if (op === 'sub') {
      const res = math.subtract(A, B) as number[][];
      resultTex = `${aTex} - ${bTex} = ${matrixToLatex(res, decimalPlaces, scientificNotation)}`;
      explanation = 'Se resta cada entrada de B a su correspondiente en A.';
    } else if (op === 'mul') {
      const res = math.multiply(A, B) as number[][];
      resultTex = `${aTex} \\cdot ${bTex} = ${matrixToLatex(res, decimalPlaces, scientificNotation)}`;
      explanation = 'Cada entrada (i, j) es el producto punto de la fila i de A con la columna j de B.';
    } else if (op === 'det') {
      const d = Number(math.det(A));
      const dStr = formatResultNumber(d, decimalPlaces, scientificNotation);
      resultTex = `\\det${aTex} = ${dStr}`;
      explanation =
        Math.abs(d) < 1e-10
          ? 'El determinante es 0: la matriz es singular y no tiene inversa.'
          : 'Determinante distinto de 0: la matriz es invertible y sus columnas son linealmente independientes.';
    } else if (op === 'trans') {
      const res = math.transpose(A) as number[][];
      resultTex = `${aTex}^{\\mathsf{T}} = ${matrixToLatex(res, decimalPlaces, scientificNotation)}`;
      explanation = 'Las filas de A pasan a convertirse en las columnas de la transpuesta.';
    } else if (op === 'inv') {
      const d = Number(math.det(A));
      if (Math.abs(d) < 1e-10) {
        error = 'La matriz A es singular (det(A) = 0), por lo que no existe su inversa A⁻¹.';
      } else {
        const res = math.inv(A) as number[][];
        resultTex = `${aTex}^{-1} = ${matrixToLatex(res, decimalPlaces, scientificNotation)}`;
        explanation = `Calculada usando det(A) = ${formatResultNumber(d, decimalPlaces, scientificNotation)}; cumple A · A⁻¹ = I.`;
      }
    } else if (op === 'trace') {
      const tr = A.reduce((acc, row, idx) => acc + row[idx], 0);
      const diagTerms = A.map((row, idx) => formatResultNumber(row[idx], decimalPlaces, false)).join(' + ');
      resultTex = `\\operatorname{tr}(A) = ${diagTerms} = ${formatResultNumber(tr, decimalPlaces, scientificNotation)}`;
      explanation = 'La traza es la suma de los elementos de la diagonal principal.';
    }
  } catch {
    error = 'No se pudo completar la operación matricial con los valores ingresados.';
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-6">
          {/* Compact Dimension + Operation Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-border bg-muted/60 p-1">
              {([2, 3] as const).map((dim) => (
                <button
                  key={dim}
                  type="button"
                  onClick={() => changeSize(dim)}
                  className={cn(
                    'rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer',
                    size === dim
                      ? 'bg-card text-foreground shadow-2xs ring-1 ring-border'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <KatexMath tex={`${dim} \\times ${dim}`} />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const idGrid = makeGrid(size, []);
                  setMatA(idGrid);
                  setMatB(idGrid);
                }}
                title="Restablecer a matriz identidad"
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Identidad</span>
              </Button>

              <ActionMenu
                align="right"
                widthClass="w-56"
                triggerLabel="Seleccionar operación matricial"
                trigger={
                  <span className="inline-flex h-9 items-center gap-2 rounded-xl border border-primary/35 bg-accent/50 px-3 text-xs font-semibold text-foreground transition-colors hover:bg-accent cursor-pointer">
                    <KatexMath tex={activeOp.tex} className="text-primary" />
                    <span>{activeOp.label}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </span>
                }
              >
                {(close) => (
                  <div className="space-y-0.5">
                    {OPS.map((o) => (
                      <ActionMenuItem
                        key={o.id}
                        label={<KatexMath tex={o.tex} />}
                        hint={o.label}
                        active={op === o.id}
                        onClick={() => {
                          setOp(o.id);
                          close();
                        }}
                      />
                    ))}
                  </div>
                )}
              </ActionMenu>
            </div>
          </div>

          {/* Primary Matrix Typing Grids */}
          <div className={cn('grid gap-4', activeOp.needsB ? 'md:grid-cols-2' : 'mx-auto max-w-sm')}>
            <div className="space-y-2 rounded-2xl border border-border bg-muted/25 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Matriz <KatexMath tex="A" />
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {size}×{size}
                </span>
              </div>
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
              >
                {matA.map((row, r) =>
                  row.map((val, c) => (
                    <Input
                      key={`a-${r}-${c}`}
                      type="text"
                      value={val}
                      onFocus={() => setFocusedCell({ mat: 'A', r, c })}
                      onChange={(e) => updateCell(setMatA, r, c, e.target.value)}
                      className="h-11 text-center font-mono text-base"
                      aria-label={`A fila ${r + 1} columna ${c + 1}`}
                    />
                  ))
                )}
              </div>
            </div>

            {activeOp.needsB && (
              <div className="space-y-2 rounded-2xl border border-border bg-muted/25 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    Matriz <KatexMath tex="B" />
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {size}×{size}
                  </span>
                </div>
                <div
                  className="grid gap-2"
                  style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
                >
                  {matB.map((row, r) =>
                    row.map((val, c) => (
                      <Input
                        key={`b-${r}-${c}`}
                        type="text"
                        value={val}
                        onFocus={() => setFocusedCell({ mat: 'B', r, c })}
                        onChange={(e) => updateCell(setMatB, r, c, e.target.value)}
                        className="h-11 text-center font-mono text-base"
                        aria-label={`B fila ${r + 1} columna ${c + 1}`}
                      />
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Collapsible Scientific Symbols */}
          <ScientificMiniBar
            label={`Símbolos en ${focusedCell.mat}[${focusedCell.r + 1},${focusedCell.c + 1}]`}
            keys={SCIENTIFIC_NUM_KEYS}
            onInsert={insertIntoFocused}
          />
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!error && resultTex && (
        <div className="space-y-3">
          <Card className="border-primary/30 bg-accent/40">
            <CardContent className="p-5">
              <div className="overflow-x-auto rounded-xl border border-border bg-card p-4 text-center">
                <KatexMath tex={resultTex} display className="text-lg" />
              </div>
            </CardContent>
          </Card>

          {explanation && (
            <DisclosureAccordion
              key={`${experienceLevel}-${op}`}
              defaultOpen={experienceLevel === 'student'}
              title="¿Cómo se calcula?"
              icon={<Info className="h-4 w-4" />}
            >
              <p className="text-xs leading-relaxed text-muted-foreground">
                {explanation}
              </p>
            </DisclosureAccordion>
          )}
        </div>
      )}
    </div>
  );
}
