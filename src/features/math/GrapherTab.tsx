import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as math from 'mathjs';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Lightbulb,
  ChevronDown,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { KatexMath } from '@/components/ui/katex-math';
import { MathFormulaInput } from '@/components/ui/math-formula-input';
import { ActionMenu, ActionMenuItem } from '@/components/ui/disclosure';
import { latexToAsciiMath } from '@/lib/mathFormat';
import { exprToLatex } from '@/lib/mathLatex';
import { useAppStore } from '@/store/useAppStore';

const CURVE_COLORS = ['#0a84ff', '#30d158', '#ff9f0a', '#ff453a', '#bf5af2'];
const EXPLICIT_PREFIX = /^(?:y|f\s*\*?\s*\(\s*x\s*\))\s*=\s*/i;

const PRESETS = [
  { label: 'Parábola', latex: 'x^{2} - 4' },
  { label: 'Fracción y parábola', latex: '\\frac{1}{x};\\; x^{2} - 2' },
  { label: 'Seno y coseno', latex: '\\sin\\left(x\\right);\\; \\cos\\left(x\\right)' },
  { label: 'Circunferencia', latex: 'x^{2} + y^{2} = 9' },
];

interface CompiledCurve {
  rawPart: string;
  color: string;
  isImplicit: boolean;
  compiled: math.EvalFunction | null;
  parseError: string | null;
}

interface GraphRange {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

interface GrapherTabProps {
  initialExpr?: string;
}

export function GrapherTab({ initialExpr }: GrapherTabProps) {
  const theme = useAppStore((s) => s.theme);
  const [latexInput, setLatexInput] = useState(
    initialExpr ? exprToLatex(initialExpr) : 'x^{2} - 4;\\; \\sin\\left(x\\right) \\cdot 3'
  );
  const [range, setRange] = useState<GraphRange>({
    xMin: -10,
    xMax: 10,
    yMin: -6,
    yMax: 6,
  });
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canvasTick, setCanvasTick] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; orig: GraphRange } | null>(
    null
  );
  const pinchRef = useRef<{ dist: number; orig: GraphRange } | null>(null);
  const pendingRangeRef = useRef<GraphRange | null>(null);
  const rangeRafRef = useRef<number | null>(null);
  const pendingCursorRef = useRef<{ x: number; y: number } | null>(null);
  const cursorRafRef = useRef<number | null>(null);

  const scheduleRangeUpdate = useCallback((nextRange: GraphRange) => {
    pendingRangeRef.current = nextRange;
    if (rangeRafRef.current !== null) return;
    rangeRafRef.current = window.requestAnimationFrame(() => {
      rangeRafRef.current = null;
      if (pendingRangeRef.current) {
        setRange(pendingRangeRef.current);
        pendingRangeRef.current = null;
      }
    });
  }, []);

  const scheduleCursorUpdate = useCallback((coords: { x: number; y: number }) => {
    pendingCursorRef.current = coords;
    if (cursorRafRef.current !== null) return;
    cursorRafRef.current = window.requestAnimationFrame(() => {
      cursorRafRef.current = null;
      if (pendingCursorRef.current) {
        setCursorCoords(pendingCursorRef.current);
        pendingCursorRef.current = null;
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      if (rangeRafRef.current !== null) cancelAnimationFrame(rangeRafRef.current);
      if (cursorRafRef.current !== null) cancelAnimationFrame(cursorRafRef.current);
    };
  }, []);

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `solverx-grafica-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
    toast.success('Gráfica exportada como PNG');
  };

  // Redraw crisply whenever the viewport or split-screen container resizes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    let rafId: number | null = null;
    const ro = new ResizeObserver(() => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setCanvasTick((t) => t + 1);
      });
    });
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (initialExpr) {
      const converted = initialExpr
        .split(';')
        .map((s) => exprToLatex(s))
        .join(';\\; ');
      setLatexInput(converted);
    }
  }, [initialExpr]);

  const asciiInput = useMemo(() => latexToAsciiMath(latexInput), [latexInput]);
  const activeExpressions = useMemo(
    () =>
      asciiInput
        .split(';')
        .map((p) => p.trim())
        .filter(Boolean),
    [asciiInput]
  );

  // Pre-compile expressions ONCE per formula edit (zero recompilation during pan/zoom!)
  const compiledCurves = useMemo<CompiledCurve[]>(() => {
    return activeExpressions.map((rawPart, idx) => {
      const color = CURVE_COLORS[idx % CURVE_COLORS.length];
      try {
        const cleaned = rawPart.replace(EXPLICIT_PREFIX, '');
        const isImplicit = rawPart.includes('=') && !EXPLICIT_PREFIX.test(rawPart);
        if (isImplicit) {
          const [lhs, rhs] = rawPart.split('=');
          return {
            rawPart,
            color,
            isImplicit: true,
            compiled: math.compile(`(${lhs}) - (${rhs})`),
            parseError: null,
          };
        }
        return {
          rawPart,
          color,
          isImplicit: false,
          compiled: math.compile(cleaned),
          parseError: null,
        };
      } catch {
        return {
          rawPart,
          color,
          isImplicit: false,
          compiled: null,
          parseError: `No se pudo graficar: "${rawPart}"`,
        };
      }
    });
  }, [activeExpressions]);

  // Memoize legend LaTeX strings so panning/hovering doesn't recompute AST->LaTeX
  const legendItems = useMemo(
    () =>
      activeExpressions.map((ex, i) => ({
        key: `${ex}-${i}`,
        color: CURVE_COLORS[i % CURVE_COLORS.length],
        tex: ex.includes('=') ? exprToLatex(ex) : `f_${i + 1}(x) = ${exprToLatex(ex)}`,
      })),
    [activeExpressions]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Cap DPR at 2 to prevent 9x–16x pixel fill cost on 3x/4x mobile screens
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 680;
    const height = canvas.clientHeight || 380;
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = theme === 'dark';
    ctx.fillStyle = isDark ? '#1c1c1e' : '#ffffff';
    ctx.fillRect(0, 0, width, height);

    const { xMin, xMax, yMin, yMax } = range;
    const xSpan = xMax - xMin;
    const ySpan = yMax - yMin;
    const toCanvasX = (x: number) => ((x - xMin) / xSpan) * width;
    const toCanvasY = (y: number) => height - ((y - yMin) / ySpan) * height;

    const step = Math.pow(10, Math.floor(Math.log10(xSpan / 6)));
    const niceStep = xSpan / step > 12 ? step * 2 : step;

    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1;
    ctx.font = '11px ui-monospace, "SF Mono", "JetBrains Mono", monospace';
    ctx.fillStyle = isDark ? '#98989d' : '#6e6e73';

    // Batch vertical & horizontal grid lines into single stroke call for speed
    ctx.beginPath();
    for (let x = Math.ceil(xMin / niceStep) * niceStep; x <= xMax; x += niceStep) {
      const px = toCanvasX(x);
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
    }
    for (let y = Math.ceil(yMin / niceStep) * niceStep; y <= yMax; y += niceStep) {
      const py = toCanvasY(y);
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
    }
    ctx.stroke();

    // Draw axis labels
    const xAxisLabelY = Math.min(Math.max(toCanvasY(0) + 14, 14), height - 6);
    for (let x = Math.ceil(xMin / niceStep) * niceStep; x <= xMax; x += niceStep) {
      if (Math.abs(x) > 1e-9) {
        ctx.fillText(parseFloat(x.toFixed(2)).toString(), toCanvasX(x) + 3, xAxisLabelY);
      }
    }
    const yAxisLabelX = Math.min(Math.max(toCanvasX(0) + 5, 6), width - 34);
    for (let y = Math.ceil(yMin / niceStep) * niceStep; y <= yMax; y += niceStep) {
      if (Math.abs(y) > 1e-9) {
        ctx.fillText(parseFloat(y.toFixed(2)).toString(), yAxisLabelX, toCanvasY(y) - 3);
      }
    }

    ctx.strokeStyle = isDark ? '#52525b' : '#a1a1aa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (xMin <= 0 && xMax >= 0) {
      const px = toCanvasX(0);
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
    }
    if (yMin <= 0 && yMax >= 0) {
      const py = toCanvasY(0);
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
    }
    ctx.stroke();

    let parseErr: string | null = null;
    // Reusable evaluation scope objects avoid thousands of GC allocations per frame
    const scope1D = { x: 0, X: 0 };
    const scope2D = { x: 0, X: 0, y: 0, Y: 0 };

    for (let idx = 0; idx < compiledCurves.length; idx++) {
      const curve = compiledCurves[idx];
      if (!curve.compiled) {
        parseErr = curve.parseError;
        continue;
      }

      ctx.strokeStyle = curve.color;
      ctx.lineWidth = 2.25;

      try {
        if (curve.isImplicit) {
          // Adaptive marching-squares grid keeps pan/pinch at 60fps on low-end phones
          const cols = isInteracting ? 68 : 112;
          const rows = isInteracting ? 46 : 76;
          const dx = xSpan / cols;
          const dy = ySpan / rows;
          const stride = cols + 1;
          const grid = new Float64Array((rows + 1) * stride);

          for (let r = 0; r <= rows; r++) {
            const y = yMin + r * dy;
            scope2D.y = y;
            scope2D.Y = y;
            const rowOffset = r * stride;
            for (let c = 0; c <= cols; c++) {
              const x = xMin + c * dx;
              scope2D.x = x;
              scope2D.X = x;
              const val = Number(curve.compiled.evaluate(scope2D));
              grid[rowOffset + c] = Number.isFinite(val) ? val : NaN;
            }
          }

          ctx.beginPath();
          for (let r = 0; r < rows; r++) {
            const rowOffset = r * stride;
            const nextRowOffset = rowOffset + stride;
            const y0 = yMin + r * dy;
            for (let c = 0; c < cols; c++) {
              const v00 = grid[rowOffset + c];
              const v10 = grid[rowOffset + c + 1];
              const v01 = grid[nextRowOffset + c];
              const v11 = grid[nextRowOffset + c + 1];
              if (
                Number.isNaN(v00) ||
                Number.isNaN(v10) ||
                Number.isNaN(v01) ||
                Number.isNaN(v11)
              ) {
                continue;
              }

              let pCount = 0;
              let p0x = 0;
              let p0y = 0;
              let p1x = 0;
              let p1y = 0;
              const x0 = xMin + c * dx;

              const pushPt = (px: number, py: number) => {
                if (pCount === 0) {
                  p0x = px;
                  p0y = py;
                } else if (pCount === 1) {
                  p1x = px;
                  p1y = py;
                }
                pCount++;
              };

              if ((v00 > 0) !== (v10 > 0)) pushPt(x0 + (dx * v00) / (v00 - v10), y0);
              if ((v10 > 0) !== (v11 > 0)) pushPt(x0 + dx, y0 + (dy * v10) / (v10 - v11));
              if ((v01 > 0) !== (v11 > 0)) pushPt(x0 + (dx * v01) / (v01 - v11), y0 + dy);
              if ((v00 > 0) !== (v01 > 0)) pushPt(x0, y0 + (dy * v00) / (v00 - v01));

              if (pCount >= 2) {
                ctx.moveTo(toCanvasX(p0x), toCanvasY(p0y));
                ctx.lineTo(toCanvasX(p1x), toCanvasY(p1y));
              }
            }
          }
          ctx.stroke();
        } else {
          // Adaptive sample density: ~1 sample/px while dragging, 1.5x when settled
          const samples = Math.min(
            1400,
            Math.max(240, Math.round(width * (isInteracting ? 1 : 1.5)))
          );
          ctx.beginPath();
          let penDown = false;
          let prevY = 0;
          let plottedPoints = 0;
          let lastEvalErr: string | null = null;

          for (let i = 0; i <= samples; i++) {
            const x = xMin + (i / samples) * xSpan;
            scope1D.x = x;
            scope1D.X = x;
            let y: number;
            try {
              y = Number(curve.compiled.evaluate(scope1D));
            } catch (e) {
              if (!lastEvalErr && e instanceof Error) lastEvalErr = e.message;
              penDown = false;
              continue;
            }
            if (!Number.isFinite(y) || Math.abs(y) > 1e5) {
              penDown = false;
              continue;
            }
            plottedPoints++;
            const px = toCanvasX(x);
            const py = toCanvasY(y);
            if (!penDown || Math.abs(py - prevY) > height) {
              ctx.moveTo(px, py);
              penDown = true;
            } else {
              ctx.lineTo(px, py);
            }
            prevY = py;
          }
          ctx.stroke();
          if (plottedPoints === 0 && lastEvalErr) {
            parseErr = `No se pudo evaluar "${curve.rawPart}": ${lastEvalErr}`;
          }
        }
      } catch {
        parseErr = `No se pudo graficar: "${curve.rawPart}"`;
      }
    }

    setError(parseErr);
  }, [compiledCurves, range, theme, canvasTick, isInteracting]);

  const zoom = useCallback((factor: number) => {
    setRange((r) => {
      const cx = (r.xMin + r.xMax) / 2;
      const cy = (r.yMin + r.yMax) / 2;
      const hx = ((r.xMax - r.xMin) / 2) * factor;
      const hy = ((r.yMax - r.yMin) / 2) * factor;
      return { xMin: cx - hx, xMax: cx + hx, yMin: cy - hy, yMax: cy + hy };
    });
  }, []);

  return (
    <Card className="mx-auto max-w-5xl">
      <CardContent className="space-y-3 p-3.5 sm:p-5">
        {/* Primary Typing Stage */}
        <MathFormulaInput
          value={latexInput}
          onChange={setLatexInput}
          preset="graph"
          placeholder="Ingresa funciones (separa varias con ;)..."
        />

        {/* Compact Legend + Examples Menu */}
        <div className="flex flex-wrap items-center gap-1.5">
          <ActionMenu
            align="left"
            widthClass="w-64"
            triggerLabel="Ejemplos de gráficas"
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
                    key={p.label}
                    label={<KatexMath tex={p.latex} />}
                    hint={p.label}
                    onClick={() => {
                      setLatexInput(p.latex);
                      close();
                    }}
                  />
                ))}
              </div>
            )}
          </ActionMenu>

          {legendItems.map((item) => (
            <div
              key={item.key}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-2.5 text-xs"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <KatexMath tex={item.tex} />
            </div>
          ))}
        </div>

        {error && <p className="text-xs font-medium text-red-500">{error}</p>}

        {/* Interactive Graph Canvas with Floating Zoom Overlay */}
        <div className="relative overflow-hidden rounded-[14px] border border-border">
          <div className="absolute top-3 right-3 z-10 flex items-center gap-0.5 rounded-[12px] border border-border bg-[var(--bg-menu)] p-1 shadow-[var(--apple-shadow-menu)]">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => zoom(0.75)}
              title="Acercar"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => zoom(1.33)}
              title="Alejar"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setRange({ xMin: -10, xMax: 10, yMin: -6, yMax: 6 })}
              title="Restablecer vista"
              aria-label="Restablecer vista"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={exportPng}
              title="Exportar gráfica como PNG"
              aria-label="Exportar gráfica como PNG"
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
          <canvas
            ref={canvasRef}
            className="h-[240px] w-full touch-none cursor-grab active:cursor-grabbing sm:h-[340px] lg:h-[420px] xl:h-[480px]"
            onWheel={(e) => {
              e.preventDefault();
              zoom(e.deltaY > 0 ? 1.12 : 0.89);
            }}
            onTouchStart={(e) => {
              setIsInteracting(true);
              if (e.touches.length === 2) {
                const [a, b] = [e.touches[0], e.touches[1]];
                pinchRef.current = {
                  dist: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY),
                  orig: { ...range },
                };
                dragRef.current = null;
                return;
              }
              const t = e.touches[0];
              if (!t) return;
              dragRef.current = {
                startX: t.clientX,
                startY: t.clientY,
                orig: { ...range },
              };
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinchRef.current) {
                const [a, b] = [e.touches[0], e.touches[1]];
                const nextDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
                if (nextDist > 10 && pinchRef.current.dist > 10) {
                  const factor = pinchRef.current.dist / nextDist;
                  const { orig } = pinchRef.current;
                  const cx = (orig.xMin + orig.xMax) / 2;
                  const cy = (orig.yMin + orig.yMax) / 2;
                  const hx = ((orig.xMax - orig.xMin) / 2) * factor;
                  const hy = ((orig.yMax - orig.yMin) / 2) * factor;
                  scheduleRangeUpdate({
                    xMin: cx - hx,
                    xMax: cx + hx,
                    yMin: cy - hy,
                    yMax: cy + hy,
                  });
                }
                return;
              }
              const t = e.touches[0];
              const canvas = canvasRef.current;
              if (!t || !canvas || !dragRef.current) return;
              const rect = canvas.getBoundingClientRect();
              const { startX, startY, orig } = dragRef.current;
              const dx = ((t.clientX - startX) / rect.width) * (orig.xMax - orig.xMin);
              const dy = ((t.clientY - startY) / rect.height) * (orig.yMax - orig.yMin);
              scheduleRangeUpdate({
                xMin: orig.xMin - dx,
                xMax: orig.xMax - dx,
                yMin: orig.yMin + dy,
                yMax: orig.yMax + dy,
              });
            }}
            onTouchEnd={() => {
              dragRef.current = null;
              pinchRef.current = null;
              setIsInteracting(false);
            }}
            onMouseDown={(e) => {
              setIsInteracting(true);
              dragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                orig: { ...range },
              };
            }}
            onMouseUp={() => {
              dragRef.current = null;
              setIsInteracting(false);
            }}
            onMouseLeave={() => {
              dragRef.current = null;
              setIsInteracting(false);
              setCursorCoords(null);
            }}
            onMouseMove={(e) => {
              const canvas = canvasRef.current;
              if (!canvas) return;
              const rect = canvas.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width;
              const ny = 1 - (e.clientY - rect.top) / rect.height;
              scheduleCursorUpdate({
                x: range.xMin + nx * (range.xMax - range.xMin),
                y: range.yMin + ny * (range.yMax - range.yMin),
              });

              if (dragRef.current) {
                const { startX, startY, orig } = dragRef.current;
                const dx = ((e.clientX - startX) / rect.width) * (orig.xMax - orig.xMin);
                const dy = ((e.clientY - startY) / rect.height) * (orig.yMax - orig.yMin);
                scheduleRangeUpdate({
                  xMin: orig.xMin - dx,
                  xMax: orig.xMax - dx,
                  yMin: orig.yMin + dy,
                  yMax: orig.yMax + dy,
                });
              }
            }}
          />

          {cursorCoords && (
            <div className="pointer-events-none absolute right-3 bottom-3 rounded-[9px] border border-border bg-[var(--bg-menu)] px-2.5 py-1 font-mono text-xs tabular-nums text-foreground shadow-[var(--apple-shadow-card)]">
              ({cursorCoords.x.toFixed(2)}, {cursorCoords.y.toFixed(2)})
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
