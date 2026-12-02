import { useEffect, useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Orbit,
  Plus,
  Radiation,
  Thermometer,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  ELEMENTS_118,
  type ChemicalElement,
} from './elements118';
import { configToLatex, getElementProfile } from './elementDetails';
import { ContentModal } from '@/components/ui/disclosure';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import { KatexMath } from '@/components/ui/katex-math';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

type DetailTab = 'summary' | 'structure' | 'properties';

const SHELL_LETTERS = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'] as const;

interface ElementDetailModalProps {
  element: ChemicalElement | null;
  onClose: () => void;
  onSelectZ: (z: number) => void;
  onInsertElement: (symbol: string) => void;
}

function formatTemp(celsius: number | null): string {
  if (celsius === null) return 'No determinado';
  const kelvin = +(celsius + 273.15).toFixed(2);
  return `${celsius} °C  (${kelvin} K)`;
}

function getOxBadgeClass(state: string): string {
  const s = state.trim();
  if (s.startsWith('+')) {
    return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
  }
  if (s.startsWith('-')) {
    return 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300';
  }
  return 'border-border bg-muted text-muted-foreground';
}

function BohrDiagram({
  symbol,
  z,
  shells,
}: {
  symbol: string;
  z: number;
  shells: number[];
}) {
  const size = 236;
  const cx = size / 2;
  const cy = size / 2;
  const nucleusR = 23;
  const maxR = 104;
  const count = Math.max(1, shells.length);
  const step = (maxR - nucleusR - 12) / count;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`Modelo de capas electrónicas de ${symbol}: ${shells.join(', ')}`}
      className="mx-auto h-48 w-48 shrink-0 sm:h-52 sm:w-52"
    >
      {/* Concentric shells */}
      {shells.map((electrons, idx) => {
        const r = nucleusR + 12 + (idx + 1) * step;
        const isValence = idx === shells.length - 1;
        const dotR = shells.length >= 6 ? 2.6 : 3.2;

        return (
          <g key={idx}>
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="currentColor"
              strokeWidth={isValence ? 1.4 : 1}
              strokeDasharray={isValence ? undefined : '2.5 2.5'}
              className={
                isValence
                  ? 'text-primary/70'
                  : 'text-muted-foreground/35'
              }
            />
            {Array.from({ length: electrons }).map((_, eIdx) => {
              const angle = (2 * Math.PI * eIdx) / Math.max(1, electrons) - Math.PI / 2;
              const ex = cx + r * Math.cos(angle);
              const ey = cy + r * Math.sin(angle);
              return (
                <circle
                  key={eIdx}
                  cx={ex}
                  cy={ey}
                  r={dotR}
                  className={
                    isValence
                      ? 'fill-primary'
                      : 'fill-foreground/75'
                  }
                />
              );
            })}
          </g>
        );
      })}

      {/* Nucleus */}
      <circle
        cx={cx}
        cy={cy}
        r={nucleusR}
        className="fill-primary/15 stroke-primary"
        strokeWidth="1.75"
      />
      <text
        x={cx}
        y={cy - 4}
        textAnchor="middle"
        className="fill-muted-foreground font-mono text-[9px] font-semibold"
      >
        Z={z}
      </text>
      <text
        x={cx}
        y={cy + 11}
        textAnchor="middle"
        className="fill-foreground text-[14px] font-bold"
      >
        {symbol}
      </text>
    </svg>
  );
}

export function ElementDetailModal({
  element,
  onClose,
  onSelectZ,
  onInsertElement,
}: ElementDetailModalProps) {
  const [tab, setTab] = useState<DetailTab>('summary');
  const openWordInDictionary = useAppStore((s) => s.openWordInDictionary);

  const profile = useMemo(
    () => (element ? getElementProfile(element) : null),
    [element]
  );

  // Keyboard navigation between Z-1 and Z+1 while modal is open
  useEffect(() => {
    if (!element) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' && element.z > 1) {
        e.preventDefault();
        onSelectZ(element.z - 1);
      } else if (e.key === 'ArrowRight' && element.z < ELEMENTS_118.length) {
        e.preventDefault();
        onSelectZ(element.z + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [element, onSelectZ]);

  const copySummary = useMemo(() => {
    if (!element || !profile) return '';
    const parts = [
      `${element.symbol} (${element.name})`,
      `Z = ${element.z}`,
      `M = ${element.mass} g/mol`,
      `${CATEGORY_LABELS[element.category]} · Período ${profile.period} · ${profile.groupLabel} · Bloque ${profile.block}`,
      `Configuración: ${element.config}`,
      `Estados de oxidación: ${profile.ox}`,
      `Electronegatividad (Pauling): ${profile.en ?? 'N/D'}`,
      `1.ª Energía de ionización: ${profile.ie ? `${profile.ie} kJ/mol` : 'N/D'}`,
      `Radio atómico: ${profile.rad ? `${profile.rad} pm` : 'N/D'}`,
      `Fusión / Ebullición: ${formatTemp(profile.mp)} / ${formatTemp(profile.bp)}`,
    ];
    return parts.join(' | ');
  }, [element, profile]);

  if (!element || !profile) {
    return (
      <ContentModal open={false} onClose={onClose} title="">
        {null}
      </ContentModal>
    );
  }

  const prevEl = element.z > 1 ? ELEMENTS_118[element.z - 2] : null;
  const nextEl =
    element.z < ELEMENTS_118.length ? ELEMENTS_118[element.z] : null;
  const oxList = profile.ox
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // Electronegativity percentage on Pauling 0.7..4.0 scale
  const enPercent =
    profile.en !== null
      ? Math.max(4, Math.min(100, ((profile.en - 0.7) / (4.0 - 0.7)) * 100))
      : 0;

  const fullConfigLatex = configToLatex(profile.fullConfig);

  const propertyRows: Array<{ label: string; value: string; hint?: string }> = [
    {
      label: 'Masa atómica estándar',
      value: `${element.mass} g/mol`,
      hint: `${element.mass} u (Da)`,
    },
    {
      label: 'Estado físico (25 °C, 1 atm)',
      value: element.phase,
    },
    {
      label: 'Punto de fusión',
      value: formatTemp(profile.mp),
    },
    {
      label: 'Punto de ebullición',
      value: formatTemp(profile.bp),
    },
    {
      label: 'Densidad',
      value:
        profile.density !== null
          ? `${profile.density} ${element.phase === 'Gas' ? 'g/L' : 'g/cm³'}`
          : 'No determinada',
      hint: element.phase === 'Gas' ? 'a 0 °C y 1 atm' : 'a 20 °C',
    },
    {
      label: 'Radio atómico / covalente',
      value: profile.rad !== null ? `${profile.rad} pm` : 'No determinado',
      hint:
        profile.rad !== null ? `${(profile.rad / 100).toFixed(2)} Å` : undefined,
    },
    {
      label: '1.ª Energía de ionización',
      value: profile.ie !== null ? `${profile.ie} kJ/mol` : 'No determinada',
      hint:
        profile.ie !== null
          ? `${(profile.ie / 96.485).toFixed(2)} eV`
          : undefined,
    },
    {
      label: 'Electronegatividad (Pauling)',
      value: profile.en !== null ? `${profile.en}` : 'No definida',
    },
    {
      label: 'Estructura cristalina',
      value: profile.crystal,
    },
    {
      label: 'Carácter de óxidos',
      value: profile.oxideNature,
    },
    {
      label: 'Descubrimiento',
      value: profile.year,
    },
  ];

  return (
    <ContentModal
      open={Boolean(element)}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      icon={<Atom className="h-4 w-4" />}
      title={`${element.name} (${element.symbol})`}
      subtitle={`Z = ${element.z} · Período ${profile.period} · ${profile.groupLabel}`}
      headerActions={
        <div className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5">
          <button
            type="button"
            disabled={!prevEl}
            onClick={() => prevEl && onSelectZ(prevEl.z)}
            title={
              prevEl
                ? `Anterior: ${prevEl.name} (Z=${prevEl.z})`
                : 'Primer elemento'
            }
            aria-label="Elemento anterior"
            className="inline-flex h-6 items-center gap-0.5 rounded-md px-1.5 text-[11px] font-medium text-foreground transition-colors hover:bg-card disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {prevEl && (
              <span className="hidden font-mono sm:inline">{prevEl.symbol}</span>
            )}
          </button>
          <span className="mx-0.5 h-3.5 w-px bg-border" aria-hidden="true" />
          <button
            type="button"
            disabled={!nextEl}
            onClick={() => nextEl && onSelectZ(nextEl.z)}
            title={
              nextEl
                ? `Siguiente: ${nextEl.name} (Z=${nextEl.z})`
                : 'Último elemento'
            }
            aria-label="Elemento siguiente"
            className="inline-flex h-6 items-center gap-0.5 rounded-md px-1.5 text-[11px] font-medium text-foreground transition-colors hover:bg-card disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            {nextEl && (
              <span className="hidden font-mono sm:inline">{nextEl.symbol}</span>
            )}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Hero Identity Card */}
        <div className="space-y-3 rounded-[16px] border border-border bg-muted/35 p-3.5 sm:p-4">
          <div className="flex items-center gap-3.5">
            <div
              className={cn(
                'flex h-[68px] w-[68px] shrink-0 flex-col items-center justify-between rounded-2xl border p-2 font-mono sm:h-[74px] sm:w-[74px]',
                CATEGORY_STYLES[element.category]
              )}
            >
              <span className="self-start text-[10px] font-semibold leading-none opacity-85">
                {element.z}
              </span>
              <span className="text-2xl font-bold leading-none tracking-tight">
                {element.symbol}
              </span>
              <span className="text-[10px] leading-none opacity-85">
                {element.mass}
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold',
                    CATEGORY_STYLES[element.category]
                  )}
                >
                  {CATEGORY_LABELS[element.category]}
                </span>
                <span className="inline-flex items-center rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground">
                  {element.phase}
                </span>
                <span className="inline-flex items-center rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                  Bloque {profile.block}
                </span>
                {profile.isRadioactive && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/12 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    <Radiation className="h-3 w-3" />
                    Radiactivo
                  </span>
                )}
              </div>

              <div className="text-xs text-muted-foreground">
                Masa atómica estándar:{' '}
                <span className="font-mono font-semibold text-foreground">
                  {element.mass} g/mol
                </span>
              </div>
            </div>
          </div>

          {/* Subatomic particles strip */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="rounded-xl border border-border bg-card px-2.5 py-1.5">
              <div className="text-[10px] font-medium text-muted-foreground">
                Protones (p⁺)
              </div>
              <div className="font-mono text-sm font-bold text-foreground">
                {profile.protons}
              </div>
            </div>
            <div
              className="rounded-xl border border-border bg-card px-2.5 py-1.5"
              title="Estimación para el isótopo más abundante: round(M) − Z"
            >
              <div className="text-[10px] font-medium text-muted-foreground">
                Neutrones (n⁰)
              </div>
              <div className="font-mono text-sm font-bold text-foreground">
                {profile.neutrons}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card px-2.5 py-1.5">
              <div className="text-[10px] font-medium text-muted-foreground">
                Electrones (e⁻)
              </div>
              <div className="font-mono text-sm font-bold text-foreground">
                {profile.electrons}
              </div>
            </div>
          </div>
        </div>

        {/* Apple Segmented Control (Progressive Disclosure) */}
        <div
          role="tablist"
          aria-label="Secciones de información del elemento"
          className="grid grid-cols-3 rounded-[11px] bg-muted/85 p-1 dark:bg-[#141416]"
        >
          {(
            [
              { id: 'summary', label: 'Resumen', icon: FlaskConical },
              { id: 'structure', label: 'Estructura', icon: Orbit },
              { id: 'properties', label: 'Propiedades', icon: Thermometer },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  active
                    ? 'bg-card text-foreground shadow-2xs dark:bg-[#3a3a3c]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: RESUMEN QUÍMICO */}
        {tab === 'summary' && (
          <div className="space-y-3.5">
            {/* Oxidation States + Abbreviated Electron Config */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[14px] border border-border bg-card p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Estados de oxidación comunes
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {oxList.map((state) => (
                    <span
                      key={state}
                      className={cn(
                        'inline-flex min-w-[2.1rem] items-center justify-center rounded-lg border px-2 py-1 font-mono text-xs font-bold',
                        getOxBadgeClass(state)
                      )}
                    >
                      {state}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-[14px] border border-border bg-card p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Configuración electrónica
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-md bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    Valencia: {profile.valence} e⁻
                  </span>
                </div>
                <div className="mt-2 overflow-x-auto text-sm font-medium text-foreground">
                  <KatexMath tex={profile.configLatex} />
                </div>
              </div>
            </div>

            {/* Pauling Electronegativity Scale */}
            <div className="rounded-[14px] border border-border bg-card p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Electronegatividad de Pauling (χ)
                </span>
                <span className="font-mono text-sm font-bold text-foreground">
                  {profile.en !== null ? profile.en.toFixed(2) : 'No definida'}
                </span>
              </div>
              {profile.en !== null ? (
                <div className="mt-2 space-y-1.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${enPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
                    <span>
                      0.70 (Fr
                      <span className="hidden sm:inline"> · Electropositivo</span>)
                    </span>
                    <span>
                      3.98 (F
                      <span className="hidden sm:inline"> · Electronegativo</span>)
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Sin valor experimental establecido en la escala de Pauling (gas noble inerte o elemento superpesado sintético).
                </p>
              )}
            </div>

            {/* Key Periodic Trends Mini-Grid */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="rounded-[14px] border border-border bg-muted/35 p-3">
                <div className="text-[11px] text-muted-foreground">
                  1.ª Ionización (IE₁)
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold text-foreground">
                  {profile.ie !== null ? `${profile.ie} kJ/mol` : '—'}
                </div>
              </div>
              <div className="rounded-[14px] border border-border bg-muted/35 p-3">
                <div className="text-[11px] text-muted-foreground">
                  Radio atómico
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold text-foreground">
                  {profile.rad !== null ? `${profile.rad} pm` : '—'}
                </div>
              </div>
              <div className="col-span-2 rounded-[14px] border border-border bg-muted/35 p-3 sm:col-span-1">
                <div className="text-[11px] text-muted-foreground">
                  Carácter del óxido
                </div>
                <div className="mt-0.5 text-xs font-semibold text-foreground">
                  {profile.oxideNature}
                </div>
              </div>
            </div>

            {/* Lab & Industrial Applications */}
            <div className="rounded-[14px] border border-border bg-card p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Aplicaciones en química, laboratorio e industria
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-foreground">
                {profile.uses}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: ESTRUCTURA ATÓMICA Y CUÁNTICA */}
        {tab === 'structure' && (
          <div className="space-y-3.5">
            {/* Bohr Model + Electron Shells */}
            <div className="grid items-center gap-4 rounded-[14px] border border-border bg-card p-4 sm:grid-cols-[210px_1fr]">
              <BohrDiagram
                symbol={element.symbol}
                z={element.z}
                shells={profile.shells}
              />

              <div className="space-y-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Distribución por capas electrónicas
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {profile.shells.map((count, i) => {
                      const isValence = i === profile.shells.length - 1;
                      return (
                        <div
                          key={i}
                          className={cn(
                            'flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-xs',
                            isValence
                              ? 'border-primary/45 bg-primary/10 font-bold text-primary'
                              : 'border-border bg-muted/45 text-foreground'
                          )}
                        >
                          <span className="opacity-75">
                            {SHELL_LETTERS[i] ?? `n=${i + 1}`}:
                          </span>
                          <span>{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/35 p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Capa de valencia ({SHELL_LETTERS[profile.shells.length - 1] ?? profile.period})
                    </span>
                    <span className="font-mono font-bold text-primary">
                      {profile.valence} e⁻
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Subnivel característico
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      {profile.quantum.n}
                      {profile.quantum.lLetter} (Bloque {profile.block})
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quantum Numbers of the Differentiating Electron */}
            <div className="rounded-[14px] border border-border bg-card p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Números cuánticos del electrón diferencial
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Regla de Hund ({profile.quantum.n}
                  {profile.quantum.lLetter})
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-muted/35 p-2.5 text-center">
                  <div className="text-[11px] text-muted-foreground">
                    Principal
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-foreground">
                    <KatexMath tex={`n = ${profile.quantum.n}`} />
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted/35 p-2.5 text-center">
                  <div className="text-[11px] text-muted-foreground">
                    Azimutal ({profile.quantum.lLetter})
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-foreground">
                    <KatexMath tex={`l = ${profile.quantum.l}`} />
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted/35 p-2.5 text-center">
                  <div className="text-[11px] text-muted-foreground">
                    Magnético
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-foreground">
                    <KatexMath
                      tex={`m_l = ${profile.quantum.ml > 0 ? `+${profile.quantum.ml}` : profile.quantum.ml}`}
                    />
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted/35 p-2.5 text-center">
                  <div className="text-[11px] text-muted-foreground">
                    Espín
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-foreground">
                    <KatexMath
                      tex={`m_s = ${profile.quantum.ms === '+½' ? '+\\tfrac{1}{2}' : '-\\tfrac{1}{2}'}`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Kernel vs Full Aufbau Electron Configuration */}
            <div className="divide-y divide-border rounded-[14px] border border-border bg-card">
              <div className="p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Configuración abreviada (Kernel de gas noble)
                </div>
                <div className="mt-1.5 overflow-x-auto text-sm text-foreground">
                  <KatexMath tex={profile.configLatex} />
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Configuración electrónica completa (Aufbau)
                </div>
                <div className="mt-1.5 overflow-x-auto text-xs leading-relaxed text-foreground sm:text-sm">
                  <KatexMath tex={fullConfigLatex} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PROPIEDADES FISICOQUÍMICAS */}
        {tab === 'properties' && (
          <div className="overflow-hidden rounded-[14px] border border-border bg-card">
            <dl className="divide-y divide-border">
              {propertyRows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col justify-between gap-0.5 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-4"
                >
                  <dt className="text-xs font-medium text-muted-foreground">
                    {row.label}
                  </dt>
                  <dd className="flex flex-wrap items-baseline gap-1.5 sm:justify-end">
                    <span className="font-mono text-xs font-semibold text-foreground sm:text-[13px]">
                      {row.value}
                    </span>
                    {row.hint && (
                      <span className="font-mono text-[11px] text-muted-foreground">
                        · {row.hint}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
          <div className="flex items-center gap-2">
            <CopyButton
              text={copySummary}
              label="Copiar ficha"
              toastMessage={`Ficha técnica de ${element.name} copiada`}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                openWordInDictionary(element.name, 'es');
                onClose();
              }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Diccionario</span>
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => {
              onInsertElement(element.symbol);
              onClose();
              toast.success(`"${element.symbol}" añadido a Masa Molar`);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Usar en Masa Molar
          </Button>
        </div>
      </div>
    </ContentModal>
  );
}
