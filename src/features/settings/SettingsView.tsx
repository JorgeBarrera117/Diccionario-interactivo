import {
  Palette,
  Sigma,
  Volume2,
  Database,
  Sun,
  Moon,
  Monitor,
  Download,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { LANGUAGES } from '@/services/dictionary';
import { speakText } from '@/lib/speech';
import { formatResultNumber } from '@/lib/mathFormat';
import type { AccentColor, AngleUnit, FontScale, LanguageCode, ThemeMode } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { KatexMath } from '@/components/ui/katex-math';
import { DisclosureAccordion } from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark', label: 'Oscuro', icon: Moon },
  { id: 'system', label: 'Sistema', icon: Monitor },
];

const ACCENT_OPTIONS: Array<{ id: AccentColor; label: string; swatch: string }> = [
  { id: 'indigo', label: 'Índigo', swatch: 'bg-indigo-500' },
  { id: 'emerald', label: 'Esmeralda', swatch: 'bg-emerald-500' },
  { id: 'amber', label: 'Ámbar', swatch: 'bg-amber-500' },
  { id: 'rose', label: 'Rosa', swatch: 'bg-rose-500' },
  { id: 'cyan', label: 'Cian', swatch: 'bg-cyan-500' },
];

const SCALE_OPTIONS: Array<{ id: FontScale; label: string }> = [
  { id: 'compact', label: 'Compacto' },
  { id: 'normal', label: 'Normal' },
  { id: 'large', label: 'Amplio' },
];

export function SettingsView() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetSettings = useAppStore((s) => s.resetSettings);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const favorites = useAppStore((s) => s.favorites);
  const history = useAppStore((s) => s.history);
  const savedTranslations = useAppStore((s) => s.savedTranslations);
  const clearHistory = useAppStore((s) => s.clearHistory);
  const clearFavorites = useAppStore((s) => s.clearFavorites);

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      language,
      settings,
      favorites,
      history,
      savedTranslations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solverx-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Respaldo JSON descargado');
  };

  const samplePi = formatResultNumber(Math.PI, settings.decimalPlaces, false);
  const sampleAvogadro = formatResultNumber(
    602214.076,
    settings.decimalPlaces,
    settings.scientificNotation
  );

  const themeLabel =
    THEME_OPTIONS.find((t) => t.id === settings.themeMode)?.label ?? 'Sistema';
  const accentLabel =
    ACCENT_OPTIONS.find((a) => a.id === settings.accent)?.label ?? 'Índigo';
  const langShort =
    LANGUAGES.find((l) => l.code === language)?.short ?? language.toUpperCase();
  const totalSaved = favorites.length + history.length + savedTranslations.length;

  return (
    <div className="animate-section-in mx-auto max-w-2xl space-y-3">
      {/* 1. Apariencia */}
      <DisclosureAccordion
        title="Apariencia y Estilo"
        subtitle="Tema, color de acento y tamaño de interfaz"
        icon={<Palette className="h-4 w-4" />}
        badge={
          <Badge variant="secondary" className="text-[11px]">
            {themeLabel} · {accentLabel}
          </Badge>
        }
        defaultOpen
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tema
            </label>
            <div className="grid grid-cols-3 gap-2">
              {THEME_OPTIONS.map((t) => {
                const Icon = t.icon;
                const active = settings.themeMode === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateSettings({ themeMode: t.id })}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-xl border py-2.5 text-xs font-medium transition-all cursor-pointer',
                      active
                        ? 'border-primary bg-accent text-accent-foreground'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Color de acento
            </label>
            <div className="flex flex-wrap gap-2">
              {ACCENT_OPTIONS.map((a) => {
                const active = settings.accent === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => updateSettings({ accent: a.id })}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                      active
                        ? 'border-primary bg-accent text-foreground ring-1 ring-primary/40'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span className={cn('h-3 w-3 rounded-full', a.swatch)} />
                    {a.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tamaño de interfaz
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SCALE_OPTIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateSettings({ fontScale: s.id })}
                  className={cn(
                    'rounded-lg border py-2 text-xs font-medium transition-colors cursor-pointer',
                    settings.fontScale === s.id
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </DisclosureAccordion>

      {/* 2. Notación Matemática y STEM */}
      <DisclosureAccordion
        title="Notación y Precisión STEM"
        subtitle="Decimales, radianes/grados y notación científica"
        icon={<Sigma className="h-4 w-4" />}
        badge={
          <Badge variant="secondary" className="font-mono text-[11px]">
            {settings.decimalPlaces} dec. · {settings.angleUnit.toUpperCase()}
          </Badge>
        }
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Decimales en resultados
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([2, 4, 6] as const).map((dec) => (
                <button
                  key={dec}
                  type="button"
                  onClick={() => updateSettings({ decimalPlaces: dec })}
                  className={cn(
                    'rounded-lg border py-2 font-mono text-xs font-semibold transition-colors cursor-pointer',
                    settings.decimalPlaces === dec
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  {dec} dec.
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Unidad angular (trigonometría)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'rad', label: 'Radianes (rad)' },
                  { id: 'deg', label: 'Grados (°)' },
                ] as Array<{ id: AngleUnit; label: string }>
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => updateSettings({ angleUnit: u.id })}
                  className={cn(
                    'rounded-lg border py-2 text-xs font-medium transition-colors cursor-pointer',
                    settings.angleUnit === u.id
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-foreground">
                Notación científica automática
              </div>
              <div className="text-[11px] text-muted-foreground">
                Usa potencias de 10 en valores extremos
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.scientificNotation}
              onChange={(e) =>
                updateSettings({ scientificNotation: e.target.checked })
              }
              className="h-4 w-4 accent-primary"
            />
          </label>

          <div className="rounded-xl border border-primary/20 bg-accent/40 p-3 text-center">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
              Vista previa KaTeX
            </div>
            <KatexMath
              tex={`\\pi \\approx ${samplePi},\\quad N = ${sampleAvogadro}`}
              display
            />
          </div>
        </div>
      </DisclosureAccordion>

      {/* 3. Diccionario y Voz */}
      <DisclosureAccordion
        title="Diccionario y Voz"
        subtitle="Idioma predeterminado, velocidad TTS y Palabra del día"
        icon={<Volume2 className="h-4 w-4" />}
        badge={
          <Badge variant="secondary" className="font-mono text-[11px]">
            {langShort} · {settings.speechRate.toFixed(1)}×
          </Badge>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Idioma por defecto
            </label>
            <select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value as LanguageCode);
                toast.success('Idioma predeterminado actualizado');
              }}
              className="h-10 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.short} · {l.name} ({l.native})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Velocidad de voz (TTS)
              </label>
              <span className="font-mono text-xs font-semibold text-primary">
                {settings.speechRate.toFixed(1)}×
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[0.8, 1.0, 1.2].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => updateSettings({ speechRate: rate })}
                  className={cn(
                    'rounded-lg border py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer',
                    Math.abs(settings.speechRate - rate) < 0.05
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  {rate.toFixed(1)}×
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() =>
                speakText(
                  language === 'es'
                    ? 'SolverX listo para tus estudios'
                    : 'SolverX ready for your studies',
                  language,
                  settings.speechRate
                )
              }
            >
              <Volume2 className="h-3.5 w-3.5" />
              Probar voz
            </Button>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-foreground">
                Mostrar botón de Palabra del Día
              </div>
              <div className="text-[11px] text-muted-foreground">
                Acceso rápido debajo de la barra de búsqueda
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showWordOfDay}
              onChange={(e) =>
                updateSettings({ showWordOfDay: e.target.checked })
              }
              className="h-4 w-4 accent-primary"
            />
          </label>
        </div>
      </DisclosureAccordion>

      {/* 4. Datos y Almacenamiento */}
      <DisclosureAccordion
        title="Datos y Almacenamiento"
        subtitle="Exportación JSON, historial y limpieza de datos"
        icon={<Database className="h-4 w-4" />}
        badge={
          <Badge variant="secondary" className="text-[11px]">
            {totalSaved} registros
          </Badge>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-border bg-muted/40 p-3">
              <div className="font-mono text-lg font-bold text-foreground">
                {favorites.length}
              </div>
              <div className="text-[11px] text-muted-foreground">Favoritos</div>
            </div>
            <div className="rounded-xl border border-border bg-muted/40 p-3">
              <div className="font-mono text-lg font-bold text-foreground">
                {history.length}
              </div>
              <div className="text-[11px] text-muted-foreground">Historial</div>
            </div>
            <div className="rounded-xl border border-border bg-muted/40 p-3">
              <div className="font-mono text-lg font-bold text-foreground">
                {savedTranslations.length}
              </div>
              <div className="text-[11px] text-muted-foreground">Traducciones</div>
            </div>
          </div>

          <div className="space-y-2">
            <Button variant="outline" className="w-full justify-start" onClick={handleExport}>
              <Download className="h-4 w-4 text-primary" />
              Exportar respaldo de datos (.json)
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start"
              disabled={history.length === 0}
              onClick={() => {
                clearHistory();
                toast.info('Historial eliminado');
              }}
            >
              <Trash2 className="h-4 w-4 text-muted-foreground" />
              Limpiar historial de búsquedas
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start"
              disabled={favorites.length === 0}
              onClick={() => {
                clearFavorites();
                toast.info('Favoritos eliminados');
              }}
            >
              <Trash2 className="h-4 w-4 text-rose-500" />
              Vaciar lista de favoritos
            </Button>

            <Button
              variant="ghost"
              className="w-full justify-start text-muted-foreground"
              onClick={() => {
                resetSettings();
                toast.success('Ajustes restablecidos a valores por defecto');
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Restablecer ajustes de fábrica
            </Button>
          </div>
        </div>
      </DisclosureAccordion>
    </div>
  );
}
