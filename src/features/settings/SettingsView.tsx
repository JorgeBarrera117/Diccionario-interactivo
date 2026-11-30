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
  ChevronLeft,
  GraduationCap,
  Cpu,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { NAV_ITEMS } from '@/components/layout/Navbar';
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
  { id: 'indigo', label: 'Azul Apple', swatch: 'bg-[#0071e3] dark:bg-[#0a84ff]' },
  { id: 'emerald', label: 'Verde', swatch: 'bg-[#248a3d] dark:bg-[#30d158]' },
  { id: 'amber', label: 'Naranja', swatch: 'bg-[#c95f00] dark:bg-[#ff9f0a]' },
  { id: 'rose', label: 'Rojo', swatch: 'bg-[#d70015] dark:bg-[#ff453a]' },
  { id: 'cyan', label: 'Índigo', swatch: 'bg-[#5856d6] dark:bg-[#5e5ce6]' },
];

const SCALE_OPTIONS: Array<{ id: FontScale; label: string }> = [
  { id: 'compact', label: 'Compacto' },
  { id: 'normal', label: 'Normal' },
  { id: 'large', label: 'Amplio' },
];

type ConfirmAction = 'history' | 'favorites' | 'reset' | null;

function IosSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-[26px] w-[44px] shrink-0 items-center rounded-full transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35',
        checked
          ? 'bg-[#34c759] dark:bg-[#30d158]'
          : 'bg-[#d1d1d6] dark:bg-[#3a3a3c]'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-transform duration-150',
          checked ? 'translate-x-[20px]' : 'translate-x-[2px]'
        )}
      />
    </button>
  );
}

export function SettingsView() {
  const activeSection = useAppStore((s) => s.activeSection);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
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

  const prevSectionLabel =
    NAV_ITEMS.find((i) => i.id === activeSection)?.shortLabel ?? 'Volver';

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
    ACCENT_OPTIONS.find((a) => a.id === settings.accent)?.label ?? 'Azul Apple';
  const currentLangObj =
    LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];
  const totalSaved = favorites.length + history.length + savedTranslations.length;

  return (
    <div className="animate-section-in flex min-h-screen flex-col bg-background">
      {/* Standalone Apple Settings Navigation Bar (outside main top/bottom menus) */}
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="mx-auto grid h-14 max-w-2xl grid-cols-[1fr_auto_1fr] items-center px-3 sm:h-15 sm:px-6">
          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="inline-flex h-9 items-center gap-0.5 rounded-[10px] px-1.5 text-[15px] font-medium text-primary transition-opacity hover:opacity-80 active:opacity-60 cursor-pointer"
              aria-label={`Volver a ${prevSectionLabel}`}
            >
              <ChevronLeft className="h-5 w-5 -ml-1 shrink-0" />
              <span className="truncate">{prevSectionLabel}</span>
            </button>
          </div>

          <h1 className="text-[16px] font-semibold tracking-tight text-foreground">
            Ajustes
          </h1>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="inline-flex h-9 items-center rounded-[10px] px-2 text-[15px] font-semibold text-primary transition-opacity hover:opacity-80 active:opacity-60 cursor-pointer"
            >
              Listo
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-3 px-3 pt-4 pb-12 sm:px-6 sm:pt-6">
        {/* 1. Apariencia */}
      <DisclosureAccordion
        title="Apariencia y Estilo"
        subtitle="Tema, color de acento Apple y tamaño de interfaz"
        icon={<Palette className="h-4 w-4" />}
        badge={
          <Badge variant="secondary" className="text-[11px]">
            {themeLabel} · {accentLabel}
          </Badge>
        }
        defaultOpen
      >
        <div className="space-y-5">
          {/* Apple Segmented Control: Tema */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tema
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-muted/85 p-1 dark:bg-[#141416]">
              {THEME_OPTIONS.map((t) => {
                const Icon = t.icon;
                const active = settings.themeMode === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateSettings({ themeMode: t.id })}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-[9px] py-2 text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
                      active
                        ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Apple System Accent Swatches */}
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
                      'inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
                      active
                        ? 'border-foreground/25 bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#2c2c2e]'
                        : 'border-border bg-muted/50 text-muted-foreground hover:bg-card hover:text-foreground'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded-full',
                        a.swatch
                      )}
                    >
                      {active && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
                    </span>
                    {a.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Apple Segmented Control: Escala */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Tamaño de interfaz
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-muted/85 p-1 dark:bg-[#141416]">
              {SCALE_OPTIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateSettings({ fontScale: s.id })}
                  className={cn(
                    'h-8 rounded-[9px] text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
                    settings.fontScale === s.id
                      ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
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
          {/* Student / Expert profile */}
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
                      'flex flex-col items-start gap-1 rounded-[12px] border p-3 text-left transition-all active:scale-[0.98] cursor-pointer',
                      active
                        ? 'border-primary bg-muted/65 text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground'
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
            <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-muted/85 p-1 dark:bg-[#141416]">
              {([2, 4, 6] as const).map((dec) => (
                <button
                  key={dec}
                  type="button"
                  onClick={() => updateSettings({ decimalPlaces: dec })}
                  className={cn(
                    'h-8 rounded-[9px] font-mono text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer',
                    settings.decimalPlaces === dec
                      ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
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
            <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-muted/85 p-1 dark:bg-[#141416]">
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
                    'h-8 rounded-[9px] text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
                    settings.angleUnit === u.id
                      ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-muted/45 px-3.5 py-3">
            <div>
              <div className="text-xs font-semibold text-foreground">
                Notación científica automática
              </div>
              <div className="text-[11px] text-muted-foreground">
                Usa potencias de 10 en valores extremos
              </div>
            </div>
            <IosSwitch
              checked={settings.scientificNotation}
              onChange={(next) => updateSettings({ scientificNotation: next })}
              label="Notación científica automática"
            />
          </div>

          <div className="rounded-[14px] border border-border bg-muted/55 p-3.5 text-center">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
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
                <span className="flex h-10 w-full items-center justify-between gap-2 rounded-[10px] border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/60">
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
            <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-muted/85 p-1 dark:bg-[#141416]">
              {[0.8, 1.0, 1.2].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => updateSettings({ speechRate: rate })}
                  className={cn(
                    'h-8 rounded-[9px] font-mono text-xs font-medium transition-all active:scale-[0.98] cursor-pointer',
                    Math.abs(settings.speechRate - rate) < 0.05
                      ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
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

          <div className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-muted/45 px-3.5 py-3">
            <div>
              <div className="text-xs font-semibold text-foreground">
                Mostrar botón de Palabra del Día
              </div>
              <div className="text-[11px] text-muted-foreground">
                Acceso rápido debajo de la barra de búsqueda
              </div>
            </div>
            <IosSwitch
              checked={settings.showWordOfDay}
              onChange={(next) => updateSettings({ showWordOfDay: next })}
              label="Mostrar botón de Palabra del Día"
            />
          </div>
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
            <div className="rounded-[12px] border border-border bg-muted/45 p-3">
              <div className="font-mono text-lg font-bold text-foreground">
                {favorites.length}
              </div>
              <div className="text-[11px] text-muted-foreground">Favoritos</div>
            </div>
            <div className="rounded-[12px] border border-border bg-muted/45 p-3">
              <div className="font-mono text-lg font-bold text-foreground">
                {history.length}
              </div>
              <div className="text-[11px] text-muted-foreground">Historial</div>
            </div>
            <div className="rounded-[12px] border border-border bg-muted/45 p-3">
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
          <div className="space-y-2 rounded-[14px] border border-[#ff3b30]/25 bg-[#ff3b30]/[0.05] p-3 dark:border-[#ff453a]/25 dark:bg-[#ff453a]/[0.08]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#d70015] dark:text-[#ff453a]">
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

        <footer className="pt-4 text-center text-[11px] text-muted-foreground">
          SolverX · Laboratorio Académico · Pulsa <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px]">Esc</kbd> o <strong>Listo</strong> para volver
        </footer>
      </main>
    </div>
  );
}
