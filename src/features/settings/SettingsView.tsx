import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Palette,
  Sigma,
  Volume2,
  Database,
  Info,
  Sun,
  Moon,
  Monitor,
  Download,
  Upload,
  Trash2,
  RotateCcw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Cpu,
  AlertTriangle,
  Check,
  Search,
  X,
  HardDrive,
  Wifi,
  WifiOff,
  Keyboard,
  Smartphone,
  Laptop,
  Globe,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { NAV_ITEMS } from '@/components/layout/Navbar';
import { LANGUAGES } from '@/services/dictionary';
import { getAvailableVoices, speakText } from '@/lib/speech';
import { formatResultNumber } from '@/lib/mathFormat';
import { isTauriRuntime } from '@/lib/tauriBridge';
import type {
  AccentColor,
  AngleUnit,
  AppSection,
  ExperienceLevel,
  FontScale,
  ThemeMode,
} from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { KatexMath } from '@/components/ui/katex-math';
import { ActionMenu, ActionMenuItem } from '@/components/ui/disclosure';
import { cn } from '@/lib/utils';

type SettingsTab = 'appearance' | 'stem' | 'voice' | 'data' | 'about';
type ConfirmAction = 'history' | 'favorites' | 'translations' | 'calc' | 'reset' | null;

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

const SHORTCUTS = [
  { keys: 'Ctrl + K', desc: 'Abrir paleta de comandos (Spotlight)' },
  { keys: 'Ctrl + ,', desc: 'Abrir o cerrar Ajustes' },
  { keys: 'Esc', desc: 'Cerrar Ajustes, modales o menús' },
  { keys: 'Enter', desc: 'Ejecutar búsqueda o cálculo actual' },
];

function detectRuntimePlatform(): {
  label: string;
  isAndroid: boolean;
  icon: typeof Laptop;
} {
  if (typeof navigator === 'undefined') {
    return { label: 'Web', isAndroid: false, icon: Globe };
  }
  const tauri = isTauriRuntime();
  const nativePlatform = Capacitor.isNativePlatform() ? Capacitor.getPlatform() : null;
  if (nativePlatform === 'android' || /Android/i.test(navigator.userAgent)) {
    return {
      label: tauri
        ? 'Android · Rust (Tauri v2)'
        : nativePlatform === 'android'
          ? 'Android · App nativa'
          : 'Android · Navegador',
      isAndroid: true,
      icon: Smartphone,
    };
  }
  if (tauri) {
    return { label: 'Windows · Rust (Tauri v2)', isAndroid: false, icon: Laptop };
  }
  if (/Electron/i.test(navigator.userAgent)) {
    return { label: 'Windows · App de escritorio', isAndroid: false, icon: Laptop };
  }
  if (/Windows/i.test(navigator.userAgent)) {
    return { label: 'PC Windows · Web / PWA', isAndroid: false, icon: Laptop };
  }
  if (/Mac/i.test(navigator.userAgent)) {
    return { label: 'macOS · Web / PWA', isAndroid: false, icon: Laptop };
  }
  return { label: 'Navegador Web', isAndroid: false, icon: Globe };
}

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
  const favoriteLangs = useAppStore((s) => s.favoriteLangs);
  const favoriteEntries = useAppStore((s) => s.favoriteEntries);
  const history = useAppStore((s) => s.history);
  const savedTranslations = useAppStore((s) => s.savedTranslations);
  const calcHistory = useAppStore((s) => s.calcHistory);
  const clearHistory = useAppStore((s) => s.clearHistory);
  const clearFavorites = useAppStore((s) => s.clearFavorites);
  const clearSavedTranslations = useAppStore((s) => s.clearSavedTranslations);
  const clearCalcHistory = useAppStore((s) => s.clearCalcHistory);
  const importBackup = useAppStore((s) => s.importBackup);

  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmAction>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const platform = useMemo(() => detectRuntimePlatform(), []);
  const PlatformIcon = platform.icon;

  // Load system TTS voices reactively
  useEffect(() => {
    const loadVoices = () => setVoices(getAvailableVoices(language));
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      };
    }
  }, [language]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Support Android hardware back button drilling back inside mobile Settings
  useEffect(() => {
    const onHardwareBack = (e: Event) => {
      if (mobileDetailOpen && window.innerWidth < 768) {
        e.preventDefault();
        setMobileDetailOpen(false);
      }
    };
    window.addEventListener('solverx-settings-back', onHardwareBack);
    return () => window.removeEventListener('solverx-settings-back', onHardwareBack);
  }, [mobileDetailOpen]);

  const prevSectionLabel =
    NAV_ITEMS.find((i) => i.id === activeSection)?.shortLabel ?? 'Volver';
  const startSectionLabel =
    NAV_ITEMS.find((i) => i.id === settings.startSection)?.label ?? 'Diccionario';
  const themeLabel =
    THEME_OPTIONS.find((t) => t.id === settings.themeMode)?.label ?? 'Sistema';
  const accentLabel =
    ACCENT_OPTIONS.find((a) => a.id === settings.accent)?.label ?? 'Azul Apple';
  const currentLangObj =
    LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];
  const selectedVoiceObj = voices.find((v) => v.voiceURI === settings.speechVoiceURI);
  const totalSaved =
    favorites.length + history.length + savedTranslations.length + calcHistory.length;

  const samplePi = formatResultNumber(Math.PI, settings.decimalPlaces, false);
  const sampleAvogadro = formatResultNumber(
    602214.076,
    settings.decimalPlaces,
    settings.scientificNotation
  );

  const CATEGORIES = useMemo(
    () => [
      {
        id: 'appearance' as const,
        title: 'Apariencia y Estilo',
        subtitle: 'Tema, acento Apple, escala y pantalla inicial',
        summary: `${themeLabel} · ${accentLabel}`,
        keywords: 'tema oscuro claro sistema color acento azul verde naranja rojo indigo tamano escala animaciones inicio',
        icon: Palette,
        badgeBg: 'bg-[#0071e3] dark:bg-[#0a84ff]',
      },
      {
        id: 'stem' as const,
        title: 'Notación y STEM',
        subtitle: 'Perfil paso a paso, decimales, ángulos y KaTeX',
        summary: `${settings.experienceLevel === 'student' ? 'Estudiante' : 'Experto'} · ${settings.decimalPlaces} dec.`,
        keywords: 'estudiante experto decimales radianes grados trigonometria notacion cientifica katex matematicas fisica quimica',
        icon: Sigma,
        badgeBg: 'bg-[#5856d6] dark:bg-[#5e5ce6]',
      },
      {
        id: 'voice' as const,
        title: 'Diccionario y Voz',
        subtitle: 'Idioma, voz del sistema (TTS) y Palabra del día',
        summary: `${currentLangObj.short} · ${settings.speechRate.toFixed(1)}×`,
        keywords: 'idioma diccionario voz tts audio velocidad pronunciacion palabra del dia',
        icon: Volume2,
        badgeBg: 'bg-[#ff9500] dark:bg-[#ff9f0a]',
      },
      {
        id: 'data' as const,
        title: 'Datos y Respaldo',
        subtitle: 'Exportar/Importar JSON, caché offline y limpieza',
        summary: `${totalSaved} registros`,
        keywords: 'exportar importar respaldo json backup historial favoritos traducciones cache offline borrar limpiar restablecer',
        icon: Database,
        badgeBg: 'bg-[#34c759] dark:bg-[#30d158]',
      },
      {
        id: 'about' as const,
        title: 'Acerca de y Atajos',
        subtitle: 'Versión, plataforma y atajos de teclado',
        summary: 'v2.2.0',
        keywords: 'version acerca informacion plataforma android windows web atajos teclado ctrl esc',
        icon: Info,
        badgeBg: 'bg-[#6e6e73] dark:bg-[#636366]',
      },
    ],
    [
      themeLabel,
      accentLabel,
      settings.experienceLevel,
      settings.decimalPlaces,
      currentLangObj.short,
      settings.speechRate,
      totalSaved,
    ]
  );

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CATEGORIES;
    return CATEGORIES.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.keywords.includes(q)
    );
  }, [CATEGORIES, searchQuery]);

  const activeCategoryDef =
    CATEGORIES.find((c) => c.id === activeTab) ?? CATEGORIES[0];

  const handleExport = () => {
    const payload = {
      app: 'SolverX',
      version: '2.2.0',
      exportedAt: new Date().toISOString(),
      language,
      settings,
      favorites,
      favoriteLangs,
      favoriteEntries,
      history,
      savedTranslations,
      calcHistory,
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

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Formato inválido');
      }
      const { imported } = importBackup(parsed);
      toast.success(
        imported > 0
          ? `Respaldo restaurado (${imported} registros)`
          : 'Ajustes restaurados desde el respaldo'
      );
    } catch {
      toast.error('Archivo JSON inválido. Selecciona un respaldo de SolverX.');
    }
  };

  const handleClearOfflineCache = async () => {
    try {
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
      toast.success('Caché offline limpiada (tus favoritos e historial siguen intactos)');
    } catch {
      toast.error('No se pudo limpiar la caché del navegador');
    }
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

  /* Render active category detail content (shared cleanly across PC right pane & Mobile drill-down) */
  const renderTabContent = (tab: SettingsTab) => {
    if (tab === 'appearance') {
      return (
        <div className="space-y-4">
          <div className="divide-y divide-border rounded-[16px] border border-border bg-card shadow-[var(--apple-shadow-card)]">
            {/* Tema */}
            <div className="space-y-2.5 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tema
              </div>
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

            {/* Acento */}
            <div className="space-y-2.5 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Color de acento
              </div>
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

            {/* Tamaño de interfaz */}
            <div className="space-y-2.5 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tamaño de interfaz
              </div>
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

          <div className="divide-y divide-border rounded-[16px] border border-border bg-card shadow-[var(--apple-shadow-card)]">
            {/* Sección inicial */}
            <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-medium text-foreground">
                  Sección inicial al abrir
                </div>
                <div className="text-xs text-muted-foreground">
                  Módulo que se abre automáticamente al iniciar SolverX
                </div>
              </div>
              <ActionMenu
                align="right"
                widthClass="w-52"
                triggerLabel="Sección inicial al abrir"
                trigger={
                  <span className="inline-flex h-9 min-w-40 items-center justify-between gap-2 rounded-[10px] border border-border bg-muted/50 px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted cursor-pointer">
                    <span>{startSectionLabel}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </span>
                }
              >
                {(close) => (
                  <div className="space-y-0.5">
                    {NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <ActionMenuItem
                          key={item.id}
                          icon={<Icon className="h-3.5 w-3.5" />}
                          label={item.label}
                          active={settings.startSection === item.id}
                          onClick={() => {
                            updateSettings({ startSection: item.id as AppSection });
                            toast.success(`Inicio configurado en ${item.label}`);
                            close();
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </ActionMenu>
            </div>

            {/* Reducir movimiento */}
            <div className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="text-sm font-medium text-foreground">
                  Reducir animaciones
                </div>
                <div className="text-xs text-muted-foreground">
                  Desactiva transiciones para mayor rapidez y accesibilidad
                </div>
              </div>
              <IosSwitch
                checked={settings.reduceMotion}
                onChange={(next) => updateSettings({ reduceMotion: next })}
                label="Reducir animaciones"
              />
            </div>
          </div>
        </div>
      );
    }

    if (tab === 'stem') {
      return (
        <div className="space-y-4">
          <div className="divide-y divide-border rounded-[16px] border border-border bg-card shadow-[var(--apple-shadow-card)]">
            {/* Estudiante / Experto */}
            <div className="space-y-2.5 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Perfil de detalle paso a paso
              </div>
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

            {/* Decimales */}
            <div className="space-y-2.5 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Decimales en resultados
              </div>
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

            {/* Unidad angular */}
            <div className="space-y-2.5 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Unidad angular (trigonometría)
              </div>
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

            {/* Notación científica */}
            <div className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="text-sm font-medium text-foreground">
                  Notación científica automática
                </div>
                <div className="text-xs text-muted-foreground">
                  Usa potencias de 10 en valores extremos
                </div>
              </div>
              <IosSwitch
                checked={settings.scientificNotation}
                onChange={(next) => updateSettings({ scientificNotation: next })}
                label="Notación científica automática"
              />
            </div>
          </div>

          <div className="rounded-[16px] border border-border bg-card p-4 text-center shadow-[var(--apple-shadow-card)]">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Vista previa KaTeX en vivo
            </div>
            <KatexMath
              tex={`\\pi \\approx ${samplePi},\\quad N = ${sampleAvogadro}`}
              display
            />
          </div>
        </div>
      );
    }

    if (tab === 'voice') {
      return (
        <div className="space-y-4">
          <div className="divide-y divide-border rounded-[16px] border border-border bg-card shadow-[var(--apple-shadow-card)]">
            {/* Idioma por defecto */}
            <div className="space-y-2 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Idioma por defecto del Diccionario
              </div>
              <ActionMenu
                align="left"
                widthClass="w-64"
                className="w-full"
                triggerLabel="Idioma por defecto"
                trigger={
                  <span className="flex h-10 w-full items-center justify-between gap-2 rounded-[10px] border border-border bg-muted/45 px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted">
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
                          updateSettings({ speechVoiceURI: '' });
                          toast.success('Idioma predeterminado actualizado');
                          close();
                        }}
                      />
                    ))}
                  </div>
                )}
              </ActionMenu>
            </div>

            {/* Selector de voz TTS del sistema */}
            <div className="space-y-2 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Voz de lectura (TTS del sistema)
              </div>
              <ActionMenu
                align="left"
                widthClass="w-72"
                className="w-full"
                triggerLabel="Seleccionar voz TTS"
                trigger={
                  <span className="flex h-10 w-full items-center justify-between gap-2 rounded-[10px] border border-border bg-muted/45 px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted">
                    <span className="truncate">
                      {selectedVoiceObj
                        ? `${selectedVoiceObj.name} (${selectedVoiceObj.lang})`
                        : 'Automática del sistema'}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </span>
                }
              >
                {(close) => (
                  <div className="max-h-60 space-y-0.5 overflow-y-auto">
                    <ActionMenuItem
                      label="Automática del sistema"
                      hint="Recomendado"
                      active={!settings.speechVoiceURI}
                      onClick={() => {
                        updateSettings({ speechVoiceURI: '' });
                        close();
                      }}
                    />
                    {voices.map((v) => (
                      <ActionMenuItem
                        key={v.voiceURI}
                        label={v.name}
                        hint={v.lang}
                        active={settings.speechVoiceURI === v.voiceURI}
                        onClick={() => {
                          updateSettings({ speechVoiceURI: v.voiceURI });
                          close();
                        }}
                      />
                    ))}
                  </div>
                )}
              </ActionMenu>
            </div>

            {/* Velocidad TTS */}
            <div className="space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Velocidad de voz (TTS)
                </span>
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
                    settings.speechRate,
                    settings.speechVoiceURI
                  )
                }
              >
                <Volume2 className="h-3.5 w-3.5 text-primary" />
                Probar voz seleccionada
              </Button>
            </div>

            {/* Palabra del día */}
            <div className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="text-sm font-medium text-foreground">
                  Mostrar botón de Palabra del Día
                </div>
                <div className="text-xs text-muted-foreground">
                  Acceso rápido debajo del buscador del Diccionario
                </div>
              </div>
              <IosSwitch
                checked={settings.showWordOfDay}
                onChange={(next) => updateSettings({ showWordOfDay: next })}
                label="Mostrar botón de Palabra del Día"
              />
            </div>
          </div>
        </div>
      );
    }

    if (tab === 'data') {
      return (
        <div className="space-y-4">
          {/* Counters */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: 'Favoritos', val: favorites.length },
              { label: 'Historial', val: history.length },
              { label: 'Traducciones', val: savedTranslations.length },
              { label: 'Cálculos', val: calcHistory.length },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[14px] border border-border bg-card p-3.5 text-center shadow-[var(--apple-shadow-card)]"
              >
                <div className="font-mono text-xl font-bold text-foreground">
                  {item.val}
                </div>
                <div className="text-[11px] text-muted-foreground">{item.label}</div>
              </div>
            ))}
          </div>

          {/* Export / Import / Cache */}
          <div className="space-y-2 rounded-[16px] border border-border bg-card p-4 shadow-[var(--apple-shadow-card)]">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Copia de seguridad y caché
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="outline" className="w-full justify-start" onClick={handleExport}>
                <Download className="h-4 w-4 text-primary" />
                Exportar respaldo (.json)
              </Button>

              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4 text-primary" />
                Importar respaldo (.json)
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImportFile(file);
                  e.target.value = '';
                }}
              />
            </div>

            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => void handleClearOfflineCache()}
            >
              <HardDrive className="h-4 w-4 text-muted-foreground" />
              Limpiar caché offline del Service Worker
            </Button>
          </div>

          {/* Two-step protected Danger Zone */}
          <div className="space-y-2 rounded-[16px] border border-[#ff3b30]/25 bg-[#ff3b30]/[0.05] p-4 dark:border-[#ff453a]/25 dark:bg-[#ff453a]/[0.08]">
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
                  toast.info('Historial de búsquedas eliminado');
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
                : 'Vaciar favoritos del Diccionario'}
            </Button>

            <Button
              variant={pendingConfirm === 'translations' ? 'destructive' : 'outline'}
              className="w-full justify-start"
              disabled={savedTranslations.length === 0}
              onClick={() =>
                runDestructive('translations', () => {
                  clearSavedTranslations();
                  toast.info('Traducciones guardadas eliminadas');
                })
              }
            >
              <Trash2 className="h-4 w-4" />
              {pendingConfirm === 'translations'
                ? '¿Seguro? Pulsa de nuevo para vaciar traducciones'
                : 'Vaciar traducciones favoritas'}
            </Button>

            <Button
              variant={pendingConfirm === 'calc' ? 'destructive' : 'outline'}
              className="w-full justify-start"
              disabled={calcHistory.length === 0}
              onClick={() =>
                runDestructive('calc', () => {
                  clearCalcHistory();
                  toast.info('Historial de calculadora eliminado');
                })
              }
            >
              <Trash2 className="h-4 w-4" />
              {pendingConfirm === 'calc'
                ? '¿Seguro? Pulsa de nuevo para limpiar cálculos'
                : 'Limpiar historial de Calculadora'}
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
      );
    }

    /* About & Keyboard Shortcuts */
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4 rounded-[16px] border border-border bg-card p-5 shadow-[var(--apple-shadow-card)]">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="SolverX"
            className="h-14 w-14 shrink-0 rounded-[14px] border border-border object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold tracking-tight text-foreground">
                Solver<span className="text-primary">X</span>
              </h3>
              <Badge variant="secondary" className="font-mono text-[11px]">
                v2.2.0
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Diccionario interactivo, Traductor y Laboratorio STEM offline.
            </p>
          </div>
        </div>

        <div className="divide-y divide-border rounded-[16px] border border-border bg-card shadow-[var(--apple-shadow-card)]">
          <div className="flex items-center justify-between gap-3 p-4 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <PlatformIcon className="h-4 w-4 text-primary" />
              Plataforma detectada
            </span>
            <span className="font-medium text-foreground">{platform.label}</span>
          </div>
          <div className="flex items-center justify-between gap-3 p-4 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              {online ? (
                <Wifi className="h-4 w-4 text-[#248a3d] dark:text-[#30d158]" />
              ) : (
                <WifiOff className="h-4 w-4 text-[#c95f00] dark:text-[#ff9f0a]" />
              )}
              Estado de conexión
            </span>
            <span className="font-medium text-foreground">
              {online ? 'En línea' : 'Sin conexión (STEM y Favoritos listos)'}
            </span>
          </div>
        </div>

        <div className="rounded-[16px] border border-border bg-card p-4 shadow-[var(--apple-shadow-card)]">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Keyboard className="h-3.5 w-3.5 text-primary" />
            Atajos de teclado (PC)
          </div>
          <div className="divide-y divide-border">
            {SHORTCUTS.map((s) => (
              <div
                key={s.keys}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <span className="text-foreground">{s.desc}</span>
                <kbd className="shrink-0 rounded-[6px] border border-border bg-muted px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="animate-section-in min-h-screen bg-background text-foreground">
      {/* =================================================================== */}
      {/* DESKTOP / PC LAYOUT (>= 768px): macOS System Settings 2-Pane Split  */}
      {/* =================================================================== */}
      <div className="hidden h-screen overflow-hidden md:flex">
        {/* Left Navigation Sidebar */}
        <aside className="flex w-72 shrink-0 flex-col border-r border-border bg-[var(--rail-bg)]">
          <div className="flex h-15 items-center justify-between border-b border-border px-4">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="inline-flex h-9 items-center gap-1 rounded-[10px] px-2 text-sm font-medium text-primary transition-opacity hover:opacity-80 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 -ml-1" />
              <span>Volver a {prevSectionLabel}</span>
            </button>
          </div>

          <div className="p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar en Ajustes..."
                className="h-9 pl-8 pr-7 text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda de ajustes"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <nav aria-label="Categorías de Ajustes" className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
            {visibleCategories.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                Sin coincidencias para “{searchQuery}”.
              </p>
            ) : (
              visibleCategories.map((cat) => {
                const Icon = cat.icon;
                const active = activeTab === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveTab(cat.id)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]'
                        : 'text-foreground hover:bg-muted/75'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] text-white',
                        active ? 'bg-white/20' : cat.badgeBg
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{cat.title}</span>
                  </button>
                );
              })
            )}
          </nav>

          <div className="border-t border-border px-4 py-3 text-[11px] text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>SolverX v2.2.0</span>
              <kbd className="rounded-[5px] border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                Esc
              </kbd>
            </div>
          </div>
        </aside>

        {/* Right Detail Content Pane */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-15 shrink-0 items-center justify-between border-b border-border bg-background px-8">
            <div className="min-w-0">
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                {activeCategoryDef.title}
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                {activeCategoryDef.subtitle}
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setSettingsOpen(false)}
              className="px-4"
            >
              Listo
            </Button>
          </header>

          <main className="flex-1 overflow-y-auto px-8 py-6">
            <div className="mx-auto max-w-2xl">
              {renderTabContent(activeTab)}
            </div>
          </main>
        </div>
      </div>

      {/* =================================================================== */}
      {/* MOBILE / ANDROID LAYOUT (< 768px): Native Grouped List + Drill-Down */}
      {/* =================================================================== */}
      <div className="flex min-h-screen flex-col md:hidden">
        <header className="sticky top-0 z-30 border-b border-border bg-background pt-[env(safe-area-inset-top)]">
          <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-center px-3">
            <div className="flex justify-start">
              {mobileDetailOpen ? (
                <button
                  type="button"
                  onClick={() => setMobileDetailOpen(false)}
                  className="inline-flex h-9 items-center gap-0.5 rounded-[10px] px-1.5 text-[15px] font-medium text-primary active:opacity-60 cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5 -ml-1 shrink-0" />
                  <span>Ajustes</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="inline-flex h-9 items-center gap-0.5 rounded-[10px] px-1.5 text-[15px] font-medium text-primary active:opacity-60 cursor-pointer"
                  aria-label={`Volver a ${prevSectionLabel}`}
                >
                  <ChevronLeft className="h-5 w-5 -ml-1 shrink-0" />
                  <span className="truncate">{prevSectionLabel}</span>
                </button>
              )}
            </div>

            <h1 className="truncate px-1 text-[16px] font-semibold tracking-tight text-foreground">
              {mobileDetailOpen ? activeCategoryDef.title : 'Ajustes'}
            </h1>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="inline-flex h-9 items-center rounded-[10px] px-2 text-[15px] font-semibold text-primary active:opacity-60 cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-xl flex-1 px-3 pt-4 pb-10">
          {!mobileDetailOpen ? (
            <div className="space-y-4">
              {/* Mobile Search */}
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar en Ajustes..."
                  className="h-10 pl-9 pr-8 text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Native Grouped Settings Rows */}
              {visibleCategories.length === 0 ? (
                <div className="rounded-[16px] border border-border bg-card p-8 text-center text-xs text-muted-foreground">
                  Sin coincidencias para “{searchQuery}”.
                </div>
              ) : (
                <div className="divide-y divide-border overflow-hidden rounded-[16px] border border-border bg-card shadow-[var(--apple-shadow-card)]">
                  {visibleCategories.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(cat.id);
                          setMobileDetailOpen(true);
                        }}
                        className="flex min-h-[62px] w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-muted/70 cursor-pointer"
                      >
                        <span
                          className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-white',
                            cat.badgeBg
                          )}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] font-semibold text-foreground">
                            {cat.title}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {cat.summary}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/70" />
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="pt-2 text-center text-[11px] text-muted-foreground">
                SolverX v2.2.0 · {platform.label}
              </p>
            </div>
          ) : (
            renderTabContent(activeTab)
          )}
        </main>
      </div>
    </div>
  );
}
