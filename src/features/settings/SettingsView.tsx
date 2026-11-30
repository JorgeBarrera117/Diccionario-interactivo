import { useState } from 'react';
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
  ChevronDown,
  GraduationCap,
  Cpu,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { LANGUAGES } from '@/services/dictionary';
import { speakText } from '@/lib/speech';
import { formatResultNumber } from '@/lib/mathFormat';
import type {
  AccentColor,
  AngleUnit,
  ExperienceLevel,
  FontScale,
  ThemeMode,
} from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { KatexMath } from '@/components/ui/katex-math';
import {
  ActionMenu,
  ActionMenuItem,
  DisclosureAccordion,
} from '@/components/ui/disclosure';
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

type ConfirmAction = 'history' | 'favorites' | 'reset' | null;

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

  const [pendingConfirm, setPendingConfirm] = useState<ConfirmAction>(null);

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

  const runDestructive = (action: Exclude<ConfirmAction, null>, fn: () => void) => {
    if (pendingConfirm !== action) {
      setPendingConfirm(action);
      window.setTimeout(() => {
        setPendingConfirm((curr) => (curr === action ? null : curr));
      }, 4500);
      return;
    }
    setPendingConfirm(null);
    fn();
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
  const currentLangObj =
    LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];
  const totalSaved = favorites.length + history.length + savedTranslations.length;

  return (
    <div className="animate-section-in mx-auto max-w-3xl space-y-3">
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
                      'flex flex-col items-center gap-1.5 rounded-xl border py-2.5 text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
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
                      'inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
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
                    'h-9 rounded-xl border text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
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
        subtitle="Nivel Estudiante/Experto, decimales, ángulos y notación científica"
        icon={<Sigma className="h-4 w-4" />}
        badge={
          <Badge variant="secondary" className="font-mono text-[11px]">
            {settings.experienceLevel === 'student' ? 'Est.' : 'Exp.'} · {settings.decimalPlaces} dec.
          </Badge>
        }
      >
        <div className="space-y-5">
          {/* Student / Expert profile with real effect on step-by-step accordions */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Perfil de detalle paso a paso
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    id: 'student',
                    label: 'Estudiante',
                    hint: 'Abre los pasos y despejes automáticamente',
                    icon: GraduationCap,
                  },
                  {
                    id: 'expert',
                    label: 'Experto',
                    hint: 'Vista compacta: solo resultado directo',
                    icon: Cpu,
                  },
                ] as Array<{
                  id: ExperienceLevel;
                  label: string;
                  hint: string;
                  icon: typeof GraduationCap;
                }>
              ).map((item) => {
                const Icon = item.icon;
                const active = settings.experienceLevel === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateSettings({ experienceLevel: item.id })}
                    className={cn(
                      'flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all active:scale-[0.98] cursor-pointer',
                      active
                        ? 'border-primary bg-accent text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <Icon className={cn('h-3.5 w-3.5', active && 'text-primary')} />
                      {item.label}
                    </span>
                    <span className="text-[11px] leading-snug text-muted-foreground">
                      {item.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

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
                    'h-9 rounded-xl border font-mono text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer',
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
                    'h-9 rounded-xl border text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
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

          <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-3.5 py-3 cursor-pointer">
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
            {currentLangObj.short} · {settings.speechRate.toFixed(1)}×
          </Badge>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Idioma por defecto
            </label>
            <ActionMenu
              align="left"
              widthClass="w-64"
              className="w-full"
              triggerLabel="Idioma por defecto"
              trigger={
                <span className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40">
                  <span>
                    <span className="font-mono text-xs font-semibold text-primary">
                      {currentLangObj.short}
                    </span>{' '}
                    · {currentLangObj.name} ({currentLangObj.native})
                  </span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </span>
              }
            >
              {(close) => (
                <div className="space-y-0.5">
                  {LANGUAGES.map((l) => (
                    <ActionMenuItem
                      key={l.code}
                      label={`${l.short} · ${l.name}`}
                      hint={l.native}
                      active={l.code === language}
                      onClick={() => {
                        setLanguage(l.code);
                        toast.success('Idioma predeterminado actualizado');
                        close();
                      }}
                    />
                  ))}
                </div>
              )}
            </ActionMenu>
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
                    'h-9 rounded-xl border font-mono text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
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

          <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-3.5 py-3 cursor-pointer">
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
        subtitle="Exportación JSON, historial y zona de limpieza segura"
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

          <Button variant="outline" className="w-full justify-start" onClick={handleExport}>
            <Download className="h-4 w-4 text-primary" />
            Exportar respaldo de datos (.json)
          </Button>

          {/* Two-step protected Danger Zone */}
          <div className="space-y-2 rounded-2xl border border-red-500/20 bg-red-500/5 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
              <AlertTriangle className="h-3.5 w-3.5" />
              Acciones de limpieza (confirmación en 2 pasos)
            </div>

            <Button
              variant={pendingConfirm === 'history' ? 'destructive' : 'outline'}
              className="w-full justify-start"
              disabled={history.length === 0}
              onClick={() =>
                runDestructive('history', () => {
                  clearHistory();
                  toast.info('Historial eliminado');
                })
              }
            >
              <Trash2 className="h-4 w-4" />
              {pendingConfirm === 'history'
                ? '¿Seguro? Pulsa de nuevo para borrar historial'
                : 'Limpiar historial de búsquedas'}
            </Button>

            <Button
              variant={pendingConfirm === 'favorites' ? 'destructive' : 'outline'}
              className="w-full justify-start"
              disabled={favorites.length === 0}
              onClick={() =>
                runDestructive('favorites', () => {
                  clearFavorites();
                  toast.info('Favoritos eliminados');
                })
              }
            >
              <Trash2 className="h-4 w-4" />
              {pendingConfirm === 'favorites'
                ? '¿Seguro? Pulsa de nuevo para vaciar favoritos'
                : 'Vaciar lista de favoritos'}
            </Button>

            <Button
              variant={pendingConfirm === 'reset' ? 'destructive' : 'ghost'}
              className="w-full justify-start"
              onClick={() =>
                runDestructive('reset', () => {
                  resetSettings();
                  toast.success('Ajustes restablecidos a valores por defecto');
                })
              }
            >
              <RotateCcw className="h-4 w-4" />
              {pendingConfirm === 'reset'
                ? '¿Seguro? Pulsa de nuevo para restablecer'
                : 'Restablecer ajustes de fábrica'}
            </Button>
          </div>
        </div>
      </DisclosureAccordion>
    </div>
  );
}
