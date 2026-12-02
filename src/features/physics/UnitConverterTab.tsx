import { useState } from 'react';
import { ArrowLeftRight, ChevronDown } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatResultNumber } from '@/lib/mathFormat';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import { KatexMath } from '@/components/ui/katex-math';
import { ActionMenu, ActionMenuItem } from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

interface UnitDef {
  id: string;
  label: string;
  tex: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

interface UnitCategory {
  id: string;
  label: string;
  units: UnitDef[];
}

const linear = (factor: number) => ({
  toBase: (v: number) => v * factor,
  fromBase: (v: number) => v / factor,
});

const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'speed',
    label: 'Velocidad',
    units: [
      { id: 'ms', label: 'Metros / seg', tex: '\\text{m/s}', ...linear(1) },
      { id: 'kmh', label: 'Kilómetros / hora', tex: '\\text{km/h}', ...linear(1 / 3.6) },
      { id: 'mph', label: 'Millas / hora', tex: '\\text{mph}', ...linear(0.44704) },
      { id: 'kn', label: 'Nudos', tex: '\\text{kn}', ...linear(0.514444) },
    ],
  },
  {
    id: 'length',
    label: 'Longitud',
    units: [
      { id: 'm', label: 'Metros', tex: '\\text{m}', ...linear(1) },
      { id: 'km', label: 'Kilómetros', tex: '\\text{km}', ...linear(1000) },
      { id: 'cm', label: 'Centímetros', tex: '\\text{cm}', ...linear(0.01) },
      { id: 'mm', label: 'Milímetros', tex: '\\text{mm}', ...linear(0.001) },
      { id: 'mi', label: 'Millas', tex: '\\text{mi}', ...linear(1609.344) },
      { id: 'ft', label: 'Pies', tex: '\\text{ft}', ...linear(0.3048) },
    ],
  },
  {
    id: 'mass',
    label: 'Masa',
    units: [
      { id: 'kg', label: 'Kilogramos', tex: '\\text{kg}', ...linear(1) },
      { id: 'g', label: 'Gramos', tex: '\\text{g}', ...linear(0.001) },
      { id: 'mg', label: 'Miligramos', tex: '\\text{mg}', ...linear(1e-6) },
      { id: 'lb', label: 'Libras', tex: '\\text{lb}', ...linear(0.45359237) },
      { id: 't', label: 'Toneladas', tex: '\\text{t}', ...linear(1000) },
    ],
  },
  {
    id: 'energy',
    label: 'Energía',
    units: [
      { id: 'J', label: 'Joules', tex: '\\text{J}', ...linear(1) },
      { id: 'kJ', label: 'Kilojoules', tex: '\\text{kJ}', ...linear(1000) },
      { id: 'cal', label: 'Calorías', tex: '\\text{cal}', ...linear(4.184) },
      { id: 'kcal', label: 'Kilocalorías', tex: '\\text{kcal}', ...linear(4184) },
      { id: 'eV', label: 'Electronvoltios', tex: '\\text{eV}', ...linear(1.602176634e-19) },
      { id: 'kWh', label: 'Kilowatt-hora', tex: '\\text{kWh}', ...linear(3.6e6) },
    ],
  },
  {
    id: 'pressure',
    label: 'Presión',
    units: [
      { id: 'Pa', label: 'Pascales', tex: '\\text{Pa}', ...linear(1) },
      { id: 'kPa', label: 'Kilopascales', tex: '\\text{kPa}', ...linear(1000) },
      { id: 'atm', label: 'Atmósferas', tex: '\\text{atm}', ...linear(101325) },
      { id: 'bar', label: 'Bar', tex: '\\text{bar}', ...linear(100000) },
      { id: 'mmHg', label: 'mmHg (Torr)', tex: '\\text{mmHg}', ...linear(133.322368) },
    ],
  },
  {
    id: 'temp',
    label: 'Temperatura',
    units: [
      { id: 'C', label: 'Celsius', tex: '^\\circ\\text{C}', toBase: (v) => v + 273.15, fromBase: (v) => v - 273.15 },
      { id: 'K', label: 'Kelvin', tex: '\\text{K}', toBase: (v) => v, fromBase: (v) => v },
      { id: 'F', label: 'Fahrenheit', tex: '^\\circ\\text{F}', toBase: (v) => ((v - 32) * 5) / 9 + 273.15, fromBase: (v) => ((v - 273.15) * 9) / 5 + 32 },
    ],
  },
  {
    id: 'time',
    label: 'Tiempo',
    units: [
      { id: 's', label: 'Segundos', tex: '\\text{s}', ...linear(1) },
      { id: 'ms', label: 'Milisegundos', tex: '\\text{ms}', ...linear(0.001) },
      { id: 'min', label: 'Minutos', tex: '\\text{min}', ...linear(60) },
      { id: 'h', label: 'Horas', tex: '\\text{h}', ...linear(3600) },
      { id: 'd', label: 'Días', tex: '\\text{d}', ...linear(86400) },
    ],
  },
  {
    id: 'area',
    label: 'Área',
    units: [
      { id: 'm2', label: 'Metros cuadrados', tex: '\\text{m}^2', ...linear(1) },
      { id: 'cm2', label: 'Centímetros²', tex: '\\text{cm}^2', ...linear(1e-4) },
      { id: 'km2', label: 'Kilómetros²', tex: '\\text{km}^2', ...linear(1e6) },
      { id: 'ha', label: 'Hectáreas', tex: '\\text{ha}', ...linear(1e4) },
      { id: 'ft2', label: 'Pies cuadrados', tex: '\\text{ft}^2', ...linear(0.09290304) },
    ],
  },
  {
    id: 'volume',
    label: 'Volumen',
    units: [
      { id: 'L', label: 'Litros', tex: '\\text{L}', ...linear(1) },
      { id: 'mL', label: 'Mililitros', tex: '\\text{mL}', ...linear(0.001) },
      { id: 'm3', label: 'Metros cúbicos', tex: '\\text{m}^3', ...linear(1000) },
      { id: 'gal', label: 'Galones (US)', tex: '\\text{gal}', ...linear(3.785411784) },
    ],
  },
  {
    id: 'data',
    label: 'Datos',
    units: [
      { id: 'B', label: 'Bytes', tex: '\\text{B}', ...linear(1) },
      { id: 'KB', label: 'Kilobytes', tex: '\\text{KB}', ...linear(1024) },
      { id: 'MB', label: 'Megabytes', tex: '\\text{MB}', ...linear(1024 ** 2) },
      { id: 'GB', label: 'Gigabytes', tex: '\\text{GB}', ...linear(1024 ** 3) },
      { id: 'TB', label: 'Terabytes', tex: '\\text{TB}', ...linear(1024 ** 4) },
    ],
  },
];

export function UnitConverterTab() {
  const { decimalPlaces, scientificNotation } = useAppStore((s) => s.settings);
  const [catId, setCatId] = useState('speed');
  const category = UNIT_CATEGORIES.find((c) => c.id === catId) ?? UNIT_CATEGORIES[0];

  const [fromId, setFromId] = useState(category.units[1].id);
  const [toId, setToId] = useState(category.units[0].id);
  const [valStr, setValStr] = useState('100');

  const switchCategory = (nextId: string) => {
    const nextCat = UNIT_CATEGORIES.find((c) => c.id === nextId) ?? UNIT_CATEGORIES[0];
    setCatId(nextId);
    setFromId(nextCat.units[0].id);
    setToId(nextCat.units[1]?.id ?? nextCat.units[0].id);
    if (!valStr.trim()) setValStr('1');
  };

  const fromUnit = category.units.find((u) => u.id === fromId) ?? category.units[0];
  const toUnit = category.units.find((u) => u.id === toId) ?? category.units[0];
  const num = parseFloat(valStr);
  const valid = Number.isFinite(num);
  const baseVal = valid ? fromUnit.toBase(num) : 0;
  const converted = valid ? toUnit.fromBase(baseVal) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap gap-1.5">
            {UNIT_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => switchCategory(c.id)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                  catId === c.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_auto_minmax(0,1.25fr)]">
            <div className="min-w-0 space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Valor</label>
              <Input
                type="text"
                inputMode="decimal"
                value={valStr}
                onChange={(e) => setValStr(e.target.value)}
                className="h-10 font-mono"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <label className="text-xs font-medium text-muted-foreground">De</label>
              <ActionMenu
                align="left"
                widthClass="w-56"
                className="w-full"
                triggerLabel="Unidad de origen"
                trigger={
                  <span className="flex h-10 w-full items-center justify-between gap-2 rounded-[10px] border border-border bg-card px-3 text-sm text-foreground transition-colors hover:bg-muted/70">
                    <span className="truncate">
                      {fromUnit.label}{' '}
                      <span className="font-mono text-xs text-primary">({fromUnit.id})</span>
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </span>
                }
              >
                {(close) => (
                  <div className="space-y-0.5">
                    {category.units.map((u) => (
                      <ActionMenuItem
                        key={u.id}
                        label={u.label}
                        hint={u.id}
                        active={u.id === fromUnit.id}
                        onClick={() => {
                          setFromId(u.id);
                          close();
                        }}
                      />
                    ))}
                  </div>
                )}
              </ActionMenu>
            </div>

            <div className="flex justify-center">
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10"
                onClick={() => {
                  setFromId(toUnit.id);
                  setToId(fromUnit.id);
                }}
                aria-label="Intercambiar unidades"
              >
                <ArrowLeftRight className="h-4 w-4 rotate-90 transition-transform md:rotate-0" />
              </Button>
            </div>

            <div className="min-w-0 space-y-1">
              <label className="text-xs font-medium text-muted-foreground">A</label>
              <ActionMenu
                align="right"
                widthClass="w-56"
                className="w-full"
                triggerLabel="Unidad de destino"
                trigger={
                  <span className="flex h-10 w-full items-center justify-between gap-2 rounded-[10px] border border-border bg-card px-3 text-sm text-foreground transition-colors hover:bg-muted/70">
                    <span className="truncate">
                      {toUnit.label}{' '}
                      <span className="font-mono text-xs text-primary">({toUnit.id})</span>
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </span>
                }
              >
                {(close) => (
                  <div className="space-y-0.5">
                    {category.units.map((u) => (
                      <ActionMenuItem
                        key={u.id}
                        label={u.label}
                        hint={u.id}
                        active={u.id === toUnit.id}
                        onClick={() => {
                          setToId(u.id);
                          close();
                        }}
                      />
                    ))}
                  </div>
                )}
              </ActionMenu>
            </div>
          </div>

          {valid && (
            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-muted/55 p-4 text-foreground">
              <div className="min-w-0 flex-1 overflow-x-auto text-center">
                <KatexMath
                  tex={`${num}\\,${fromUnit.tex} = ${formatResultNumber(converted, decimalPlaces, scientificNotation)}\\,${toUnit.tex}`}
                  display
                  className="text-lg font-semibold sm:text-xl"
                />
              </div>
              <CopyButton
                text={`${formatResultNumber(converted, decimalPlaces, scientificNotation)} ${toUnit.id}`}
                compact
                label="Copiar conversión"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {valid && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {category.units.map((u) => (
            <Card key={u.id} className="min-w-0">
              <CardContent className="flex min-w-0 items-center justify-between gap-2 p-3.5">
                <span className="truncate text-xs font-medium text-muted-foreground">{u.label}</span>
                <span className="shrink-0 overflow-x-auto text-sm font-semibold text-foreground">
                  <KatexMath
                    tex={`${formatResultNumber(u.fromBase(baseVal), decimalPlaces, scientificNotation)}\\,${u.tex}`}
                  />
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
