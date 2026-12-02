import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { MathfieldElement } from 'mathlive';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Delete,
  RotateCcw,
  Keyboard,
  X,
} from 'lucide-react';
import { KatexMath } from '@/components/ui/katex-math';
import { cn } from '@/lib/utils';

// Lazy singleton loader so MathLive (~822 KB) never blocks initial view paint
let mathlivePromise: Promise<unknown> | null = null;
function loadMathLive(): Promise<unknown> {
  if (!mathlivePromise) {
    mathlivePromise = import('mathlive');
  }
  return mathlivePromise;
}

export type PhotomathPreset =
  | 'calc'
  | 'algebra'
  | 'graph'
  | 'chemistry'
  | 'reaction';

interface KeySpec {
  id: string;
  tex: string;
  insert: string;
  title?: string;
  accent?: boolean;
}

const MATH_STRUCT_KEYS: KeySpec[] = [
  { id: 'frac', tex: '\\frac{\\square}{\\square}', insert: '\\frac{#@}{#0}', title: 'Fracción', accent: true },
  { id: 'sq', tex: '\\square^2', insert: '#@^{2}', title: 'Al cuadrado', accent: true },
  { id: 'pow', tex: '\\square^{\\square}', insert: '#@^{#0}', title: 'Exponente', accent: true },
  { id: 'sqrt', tex: '\\sqrt{\\square}', insert: '\\sqrt{#0}', title: 'Raíz cuadrada', accent: true },
  { id: 'nroot', tex: '\\sqrt[n]{\\square}', insert: '\\sqrt[#0]{#?}', title: 'Raíz enésima', accent: true },
  { id: 'parens', tex: '(\\square)', insert: '\\left(#0\\right)', title: 'Paréntesis' },
  { id: 'abs', tex: '|\\square|', insert: '\\left|#0\\right|', title: 'Valor absoluto' },
  { id: 'sci', tex: '\\times 10^{\\square}', insert: '\\times 10^{#0}', title: 'Notación científica' },
];

const MATH_FUNC_KEYS: KeySpec[] = [
  { id: 'sin', tex: '\\sin', insert: '\\sin\\left(#0\\right)' },
  { id: 'cos', tex: '\\cos', insert: '\\cos\\left(#0\\right)' },
  { id: 'tan', tex: '\\tan', insert: '\\tan\\left(#0\\right)' },
  { id: 'log10', tex: '\\log_{10}', insert: '\\log_{10}\\left(#0\\right)' },
  { id: 'ln', tex: '\\ln', insert: '\\ln\\left(#0\\right)' },
  { id: 'exp', tex: 'e^{\\square}', insert: 'e^{#0}' },
  { id: 'pi', tex: '\\pi', insert: '\\pi' },
  { id: 'e', tex: 'e', insert: 'e' },
];

const ALGEBRA_VAR_KEYS: KeySpec[] = [
  { id: 'x', tex: 'x', insert: 'x', accent: true },
  { id: 'y', tex: 'y', insert: 'y', accent: true },
  { id: 'eq', tex: '=', insert: '=', accent: true },
  { id: 'plus', tex: '+', insert: '+' },
  { id: 'minus', tex: '-', insert: '-' },
  { id: 'mul', tex: '\\times', insert: '\\cdot ' },
  { id: 'div', tex: '\\div', insert: '\\div ' },
  { id: 'semi', tex: ';', insert: '; ', title: 'Separar varias funciones' },
];

const NUMPAD_KEYS: KeySpec[] = [
  { id: '7', tex: '7', insert: '7' },
  { id: '8', tex: '8', insert: '8' },
  { id: '9', tex: '9', insert: '9' },
  { id: 'div', tex: '\\div', insert: '\\frac{#@}{#0}', title: 'División / Fracción', accent: true },
  { id: '4', tex: '4', insert: '4' },
  { id: '5', tex: '5', insert: '5' },
  { id: '6', tex: '6', insert: '6' },
  { id: 'mul', tex: '\\times', insert: '\\times ', accent: true },
  { id: '1', tex: '1', insert: '1' },
  { id: '2', tex: '2', insert: '2' },
  { id: '3', tex: '3', insert: '3' },
  { id: 'minus', tex: '-', insert: '-', accent: true },
  { id: '0', tex: '0', insert: '0' },
  { id: 'dot', tex: '.', insert: '.' },
  { id: 'pi', tex: '\\pi', insert: '\\pi' },
  { id: 'plus', tex: '+', insert: '+', accent: true },
];

const CHEM_KEYS: KeySpec[] = [
  { id: 'sub', tex: '\\mathrm{X}_{\\square}', insert: '#@_{#0}', title: 'Subíndice químico', accent: true },
  { id: 'sub2', tex: '\\mathrm{X}_2', insert: '#@_{2}', title: 'Subíndice 2', accent: true },
  { id: 'sub3', tex: '\\mathrm{X}_3', insert: '#@_{3}', title: 'Subíndice 3', accent: true },
  { id: 'sub4', tex: '\\mathrm{X}_4', insert: '#@_{4}', title: 'Subíndice 4', accent: true },
  { id: 'group', tex: '(\\square)_{\\square}', insert: '(#0)_{#?}', title: 'Grupo con subíndice', accent: true },
  { id: 'hyd', tex: '\\cdot', insert: '\\cdot ', title: 'Hidrato (·)', accent: true },
  { id: 'H2O', tex: '\\mathrm{H_2O}', insert: '\\mathrm{H}_{2}\\mathrm{O}' },
  { id: 'CO2', tex: '\\mathrm{CO_2}', insert: '\\mathrm{CO}_{2}' },
  { id: 'O2', tex: '\\mathrm{O_2}', insert: '\\mathrm{O}_{2}' },
  { id: 'SO4', tex: '\\mathrm{SO_4}', insert: '\\mathrm{SO}_{4}' },
  { id: 'OH', tex: '\\mathrm{OH}', insert: '\\mathrm{OH}' },
  { id: 'NO3', tex: '\\mathrm{NO_3}', insert: '\\mathrm{NO}_{3}' },
  { id: 'C', tex: '\\mathrm{C}', insert: '\\mathrm{C}' },
  { id: 'H', tex: '\\mathrm{H}', insert: '\\mathrm{H}' },
  { id: 'O', tex: '\\mathrm{O}', insert: '\\mathrm{O}' },
  { id: 'Na', tex: '\\mathrm{Na}', insert: '\\mathrm{Na}' },
];

const REACTION_KEYS: KeySpec[] = [
  { id: 'arrow', tex: '\\rightarrow', insert: ' \\rightarrow ', title: 'Flecha de reacción', accent: true },
  { id: 'plus', tex: '+', insert: ' + ', title: 'Más', accent: true },
  { id: 'sub', tex: '\\mathrm{X}_{\\square}', insert: '#@_{#0}', title: 'Subíndice', accent: true },
  { id: 'sub2', tex: '\\mathrm{X}_2', insert: '#@_{2}', title: 'Subíndice 2', accent: true },
  { id: 'sub3', tex: '\\mathrm{X}_3', insert: '#@_{3}', title: 'Subíndice 3', accent: true },
  { id: 'group', tex: '(\\square)_2', insert: '(#0)_{2}', title: 'Paréntesis químico', accent: true },
  { id: 'H2', tex: '\\mathrm{H_2}', insert: '\\mathrm{H}_{2}' },
  { id: 'O2', tex: '\\mathrm{O_2}', insert: '\\mathrm{O}_{2}' },
  { id: 'H2O', tex: '\\mathrm{H_2O}', insert: '\\mathrm{H}_{2}\\mathrm{O}' },
  { id: 'CO2', tex: '\\mathrm{CO_2}', insert: '\\mathrm{CO}_{2}' },
  { id: 'HCl', tex: '\\mathrm{HCl}', insert: '\\mathrm{HCl}' },
  { id: 'Fe', tex: '\\mathrm{Fe}', insert: '\\mathrm{Fe}' },
  { id: 'Al', tex: '\\mathrm{Al}', insert: '\\mathrm{Al}' },
  { id: 'Cl2', tex: '\\mathrm{Cl_2}', insert: '\\mathrm{Cl}_{2}' },
];

interface MathFormulaInputProps {
  value: string;
  onChange: (latex: string) => void;
  onSubmit?: () => void;
  preset: PhotomathPreset;
  placeholder?: string;
  submitLabel?: string;
  collapsibleKeypad?: boolean;
  defaultKeypadOpen?: boolean;
  className?: string;
}

export function MathFormulaInput({
  value,
  onChange,
  onSubmit,
  preset,
  placeholder,
  submitLabel,
  collapsibleKeypad = true,
  defaultKeypadOpen = false,
  className,
}: MathFormulaInputProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mfRef = useRef<MathfieldElement | null>(null);
  const onChangeRef = useRef(onChange);
  const onSubmitRef = useRef(onSubmit);
  const valueRef = useRef(value);
  const [mfReady, setMfReady] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(defaultKeypadOpen);
  const [padTab, setPadTab] = useState<'main' | 'funcs' | 'num'>('main');

  onChangeRef.current = onChange;
  onSubmitRef.current = onSubmit;
  valueRef.current = value;

  useEffect(() => {
    let cancelled = false;
    let mountedMf: MathfieldElement | null = null;
    let handleInput: (() => void) | null = null;
    let handleKeyDown: ((e: KeyboardEvent) => void) | null = null;

    void loadMathLive().then(() => {
      if (cancelled) return;
      const host = hostRef.current;
      if (!host) return;

      const mf = document.createElement('math-field') as MathfieldElement;
      mf.mathVirtualKeyboardPolicy = 'manual';
      mf.value = valueRef.current;
      if (placeholder) {
        mf.setAttribute('placeholder', `\\text{${placeholder}}`);
      }

      handleInput = () => {
        onChangeRef.current(mf.value);
      };

      handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onSubmitRef.current?.();
        }
      };

      mf.addEventListener('input', handleInput);
      mf.addEventListener('keydown', handleKeyDown);
      host.innerHTML = '';
      host.appendChild(mf);
      mountedMf = mf;
      mfRef.current = mf;
      setMfReady(true);
    });

    return () => {
      cancelled = true;
      if (mountedMf) {
        if (handleInput) mountedMf.removeEventListener('input', handleInput);
        if (handleKeyDown) mountedMf.removeEventListener('keydown', handleKeyDown);
      }
      mfRef.current = null;
    };
    // Mount once per component instance; value sync handled in next effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const mf = mfRef.current;
    if (mf && mf.value !== value) {
      mf.setValue(value, { silenceNotifications: true });
    }
  }, [value]);

  const insertLatex = useCallback((snippet: string) => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.focus();
    mf.executeCommand(['insert', snippet, { selectionMode: 'placeholder' }]);
    onChangeRef.current(mf.value);
  }, []);

  const runCmd = useCallback((cmd: string) => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.focus();
    mf.executeCommand(cmd as never);
    onChangeRef.current(mf.value);
  }, []);

  const clearField = useCallback(() => {
    const mf = mfRef.current;
    if (!mf) {
      onChangeRef.current('');
      return;
    }
    mf.focus();
    mf.setValue('', { silenceNotifications: true });
    onChangeRef.current('');
  }, []);

  const isChem = preset === 'chemistry' || preset === 'reaction';

  return (
    <div className={cn('space-y-3', className)}>
      {/* 2D Visual MathLive Editor Box */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <div className="relative flex min-h-12 min-w-0 flex-1 items-center rounded-[12px] border border-border bg-card shadow-[var(--apple-shadow-card)] transition-colors focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/25 sm:min-h-13">
          {!mfReady && (
            <div className="pointer-events-none absolute inset-y-0 left-3 right-16 flex items-center overflow-hidden">
              {value ? (
                <KatexMath tex={value} className="truncate text-base text-foreground" />
              ) : (
                <span className="truncate text-sm text-muted-foreground">
                  {placeholder ?? 'Escribe una expresión...'}
                </span>
              )}
            </div>
          )}
          <div ref={hostRef} className="min-w-0 flex-1 overflow-x-auto px-1" />

          <div className="mr-2 flex shrink-0 items-center gap-1">
            {value && (
              <button
                type="button"
                onClick={clearField}
                aria-label="Limpiar fórmula"
                title="Limpiar"
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {collapsibleKeypad && (
              <button
                type="button"
                onClick={() => setKeypadOpen((o) => !o)}
                aria-expanded={keypadOpen}
                title={keypadOpen ? 'Ocultar teclado de fórmulas' : 'Abrir teclado de fórmulas'}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[9px] border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  keypadOpen
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-muted/60 text-muted-foreground hover:text-foreground'
                )}
              >
                <Keyboard className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Teclado</span>
                <ChevronDown
                  className={cn(
                    'h-3 w-3 transition-transform duration-150',
                    keypadOpen && 'rotate-180'
                  )}
                />
              </button>
            )}
          </div>
        </div>

        {onSubmit && submitLabel && (
          <button
            type="button"
            onClick={onSubmit}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-[12px] bg-primary px-6 text-sm font-medium text-primary-foreground shadow-[var(--apple-shadow-card)] transition-all hover:brightness-105 active:scale-[0.98] cursor-pointer sm:h-auto"
          >
            {submitLabel}
          </button>
        )}
      </div>

      {/* Photomath-style Visual Button Palette */}
      {keypadOpen && (
        <div className="space-y-2.5 rounded-[14px] border border-border bg-muted/45 p-3">
          {/* Toolbar header: Apple Segmented Control + cursor/edit controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {!isChem ? (
              <div className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-[10px] bg-muted/90 p-0.5 text-[11px] dark:bg-[#141416]">
                <button
                  type="button"
                  onClick={() => setPadTab('main')}
                  className={cn(
                    'shrink-0 rounded-[8px] px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                    padTab === 'main'
                      ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Fracciones y Potencias
                </button>
                <button
                  type="button"
                  onClick={() => setPadTab('funcs')}
                  className={cn(
                    'shrink-0 rounded-[8px] px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                    padTab === 'funcs'
                      ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Funciones
                </button>
                <button
                  type="button"
                  onClick={() => setPadTab('num')}
                  className={cn(
                    'shrink-0 rounded-[8px] px-2.5 py-1.5 font-medium transition-colors cursor-pointer',
                    padTab === 'num'
                      ? 'bg-card text-foreground shadow-[var(--apple-shadow-card)] dark:bg-[#3a3a3c]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Teclado 0–9
                </button>
              </div>
            ) : (
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {preset === 'reaction'
                  ? 'Teclado de Reacciones Químicas'
                  : 'Teclado de Fórmulas Químicas'}
              </span>
            )}

            {/* Photomath cursor navigation + Backspace + Clear */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Mover cursor a la izquierda"
                title="Izquierda (salir de fracción/exponente)"
                onClick={() => runCmd('moveToPreviousChar')}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-transform active:scale-95 hover:bg-muted cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Mover cursor a la derecha"
                title="Derecha (salir de fracción/exponente)"
                onClick={() => runCmd('moveToNextChar')}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-transform active:scale-95 hover:bg-muted cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Borrar carácter"
                title="Borrar"
                onClick={() => runCmd('deleteBackward')}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-600 transition-transform active:scale-95 hover:bg-rose-500/20 dark:text-rose-400 cursor-pointer"
              >
                <Delete className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Limpiar fórmula"
                title="Limpiar todo"
                onClick={clearField}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-600 transition-transform active:scale-95 hover:bg-rose-500/20 dark:text-rose-400 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Keys Grid */}
          {preset === 'chemistry' && (
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
              {CHEM_KEYS.map((k) => (
                <KeyButton key={k.id} spec={k} onPress={insertLatex} />
              ))}
            </div>
          )}

          {preset === 'reaction' && (
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {REACTION_KEYS.map((k) => (
                <KeyButton key={k.id} spec={k} onPress={insertLatex} />
              ))}
            </div>
          )}

          {!isChem && padTab === 'main' && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                {MATH_STRUCT_KEYS.map((k) => (
                  <KeyButton key={k.id} spec={k} onPress={insertLatex} />
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                {(preset === 'calc'
                  ? MATH_FUNC_KEYS
                  : preset === 'graph'
                    ? ALGEBRA_VAR_KEYS
                    : ALGEBRA_VAR_KEYS.slice(0, 7)
                ).map((k) => (
                  <KeyButton key={k.id} spec={k} onPress={insertLatex} />
                ))}
              </div>
            </div>
          )}

          {!isChem && padTab === 'funcs' && (
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
              {MATH_FUNC_KEYS.map((k) => (
                <KeyButton key={k.id} spec={k} onPress={insertLatex} />
              ))}
            </div>
          )}

          {!isChem && padTab === 'num' && (
            <div className="grid grid-cols-4 gap-1.5">
              {NUMPAD_KEYS.map((k) => (
                <KeyButton key={k.id} spec={k} onPress={insertLatex} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const KeyButton = memo(function KeyButton({
  spec,
  onPress,
}: {
  spec: KeySpec;
  onPress: (snippet: string) => void;
}) {
  return (
    <button
      type="button"
      aria-label={spec.title ?? spec.id}
      title={spec.title ?? spec.id}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onPress(spec.insert)}
      className={cn(
        'flex h-11 items-center justify-center rounded-[10px] border px-1 text-sm font-medium transition-colors active:scale-95 cursor-pointer',
        spec.accent
          ? 'border-border bg-muted/85 text-primary hover:bg-muted'
          : 'border-border bg-card text-foreground hover:bg-muted/70'
      )}
    >
      <KatexMath tex={spec.tex} />
    </button>
  );
});
