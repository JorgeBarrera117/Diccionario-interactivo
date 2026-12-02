import { useState, useMemo } from 'react';
import { BarChart3, Lightbulb, ChevronDown, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatResultNumber, parseNumericOrMath } from '@/lib/mathFormat';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CopyButton } from '@/components/ui/copy-button';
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

const DATASETS = [
  { label: 'Notas de examen', raw: '78, 85, 92, 88, 76, 95, 85, 90, 82, 88' },
  { label: 'Mediciones de laboratorio', raw: '9.78, 9.81, 9.83, 9.79, 9.82, 9.80, 9.81' },
  { label: 'Serie geométrica', raw: '2, 4, 8, 16, 32, 64' },
];

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function StatsTab() {
  const { decimalPlaces, scientificNotation } = useAppStore((s) => s.settings);
  const [rawData, setRawData] = useState(DATASETS[0].raw);

  const stats = useMemo(() => {
    const nums = rawData
      .split(/[\s,;]+/)
      .map((s) => parseNumericOrMath(s))
      .filter((n) => Number.isFinite(n));

    if (nums.length === 0) return null;

    const n = nums.length;
    const sorted = [...nums].sort((a, b) => a - b);
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const median = quantile(sorted, 0.5);
    const q1 = quantile(sorted, 0.25);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;

    const sqDiffSum = nums.reduce((acc, x) => acc + (x - mean) ** 2, 0);
    const popVar = sqDiffSum / n;
    const popStd = Math.sqrt(popVar);
    const sampleVar = n > 1 ? sqDiffSum / (n - 1) : 0;
    const sampleStd = Math.sqrt(sampleVar);
    const se = n > 1 ? sampleStd / Math.sqrt(n) : 0;

    const freq = new Map<number, number>();
    nums.forEach((v) => freq.set(v, (freq.get(v) ?? 0) + 1));
    const maxFreq = Math.max(...freq.values());
    const modes =
      maxFreq > 1
        ? Array.from(freq.entries())
            .filter(([, f]) => f === maxFreq)
            .map(([v]) => v)
        : [];

    const min = sorted[0];
    const max = sorted[n - 1];
    const range = max - min;

    const binCount = Math.min(6, Math.max(1, new Set(sorted).size));
    const binWidth = range > 0 ? range / binCount : 1;
    const bins = Array.from({ length: binCount }, (_, i) => {
      const start = min + i * binWidth;
      const end = i === binCount - 1 ? max + 1e-9 : min + (i + 1) * binWidth;
      const count = nums.filter(
        (v) => v >= start && (i === binCount - 1 ? v <= end : v < end)
      ).length;
      return {
        label:
          range === 0
            ? `${min}`
            : `${start.toFixed(1)}–${(min + (i + 1) * binWidth).toFixed(1)}`,
        count,
      };
    });

    return {
      n,
      sum,
      mean,
      median,
      modes,
      min,
      max,
      range,
      q1,
      q3,
      iqr,
      popVar,
      popStd,
      sampleVar,
      sampleStd,
      se,
      bins,
    };
  }, [rawData]);

  const fmt = (v: number) =>
    formatResultNumber(v, decimalPlaces, scientificNotation);

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Datos {stats ? `(n=${stats.n})` : ''}
            </label>

            <div className="flex items-center gap-1">
              {rawData.trim() && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRawData('')}
                  title="Limpiar datos"
                  className="h-8 gap-1 px-2 text-xs sm:px-2.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Limpiar</span>
                </Button>
              )}

              <ActionMenu
                align="right"
                widthClass="w-56"
                triggerLabel="Conjuntos de datos de ejemplo"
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
                    {DATASETS.map((d) => (
                      <ActionMenuItem
                        key={d.label}
                        label={d.label}
                        onClick={() => {
                          setRawData(d.raw);
                          close();
                        }}
                      />
                    ))}
                  </div>
                )}
              </ActionMenu>

              {stats && (
                <CopyButton
                  text={`n=${stats.n}, Media=${fmt(stats.mean)}, Mediana=${fmt(stats.median)}, s=${fmt(stats.sampleStd)}`}
                  compact
                  className="h-8 w-8"
                  label="Copiar resumen estadístico"
                  toastMessage="Resumen estadístico copiado"
                />
              )}
            </div>
          </div>

          <textarea
            rows={3}
            value={rawData}
            onChange={(e) => setRawData(e.target.value)}
            placeholder="Ej: 12, 15/2, sqrt(25), 2.5*10^1, 30"
            className="w-full rounded-2xl border border-border bg-card p-3.5 font-mono text-sm text-foreground shadow-2xs placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
          />

          <ScientificMiniBar
            label="Símbolos rápidos"
            keys={SCIENTIFIC_NUM_KEYS}
            onInsert={(snippet) => setRawData((prev) => prev + snippet)}
          />
        </CardContent>
      </Card>

      {stats && (
        <div className="space-y-3">
          {/* Primary 3-metric overview */}
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { title: 'Media', tex: `\\bar{x} = ${fmt(stats.mean)}` },
              { title: 'Mediana', tex: `\\tilde{x} = ${fmt(stats.median)}` },
              { title: 'Desv. Estándar', tex: `s = ${fmt(stats.sampleStd)}` },
            ].map((item) => (
              <Card key={item.title}>
                <CardContent className="space-y-1.5 p-4 text-center">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {item.title}
                  </div>
                  <div className="overflow-x-auto text-base font-semibold text-foreground">
                    <KatexMath tex={item.tex} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Advanced Metrics Accordion */}
          <DisclosureAccordion
            title="Métricas avanzadas"
            subtitle="Varianza, desviación poblacional, cuartiles IQR, moda y error estándar"
            icon={<SlidersHorizontal className="h-4 w-4" />}
            badge={<Badge variant="secondary">6 métricas</Badge>}
          >
            <div className="grid gap-2.5 sm:grid-cols-2">
              {[
                {
                  title: 'Moda',
                  tex: `M_o = ${stats.modes.length ? stats.modes.join(',\\,') : '\\text{Amodal}'}`,
                },
                {
                  title: 'Varianza muestral',
                  tex: `s^2 = ${fmt(stats.sampleVar)}`,
                },
                {
                  title: 'Poblacional',
                  tex: `\\sigma = ${fmt(stats.popStd)},\\; \\sigma^2 = ${fmt(stats.popVar)}`,
                },
                {
                  title: 'Cuartiles e IQR',
                  tex: `Q_1 = ${fmt(stats.q1)},\\; Q_3 = ${fmt(stats.q3)},\\; \\text{IQR} = ${fmt(stats.iqr)}`,
                },
                {
                  title: 'Rango y extremos',
                  tex: `\\text{Min} = ${fmt(stats.min)},\\; \\text{Max} = ${fmt(stats.max)},\\; R = ${fmt(stats.range)}`,
                },
                {
                  title: 'Error estándar',
                  tex: `SE = ${fmt(stats.se)}`,
                },
              ].map((m) => (
                <div
                  key={m.title}
                  className="rounded-xl border border-border bg-muted/25 p-3"
                >
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {m.title}
                  </div>
                  <div className="overflow-x-auto text-sm text-primary">
                    <KatexMath tex={m.tex} />
                  </div>
                </div>
              ))}
            </div>
          </DisclosureAccordion>

          {/* Histogram Accordion */}
          <DisclosureAccordion
            title="Distribución de frecuencias (Histograma)"
            icon={<BarChart3 className="h-4 w-4" />}
            badge={<Badge variant="secondary">{stats.bins.length} intervalos</Badge>}
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {stats.bins.map((bin, i) => {
                const maxCount = Math.max(...stats.bins.map((b) => b.count), 1);
                const pct = Math.round((bin.count / maxCount) * 100);
                return (
                  <div key={i} className="flex flex-col items-center gap-1.5">
                    <div className="flex h-24 w-full items-end justify-center rounded-xl border border-border bg-muted/30 p-2">
                      <div
                        className="w-full max-w-10 rounded-t-md bg-primary transition-all"
                        style={{ height: `${Math.max(8, pct)}%` }}
                        title={`${bin.count} datos`}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-foreground">
                      {bin.count}
                    </span>
                    <span className="truncate font-mono text-[10px] text-muted-foreground">
                      {bin.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </DisclosureAccordion>
        </div>
      )}
    </div>
  );
}
