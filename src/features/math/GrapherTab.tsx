import { useState, useEffect, useRef } from 'react';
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
import { exprToLatex, latexToAsciiMath } from '@/lib/mathFormat';
import { useAppStore } from '@/store/useAppStore';

const CURVE_COLORS = ['#0a84ff', '#30d158', '#ff9f0a', '#ff453a', '#bf5af2'];

const PRESETS = [
  { label: 'Parábola', latex: 'x^{2} - 4' },
  { label: 'Fracción y parábola', latex: '\\frac{1}{x};\\; x^{2} - 2' },
  { label: 'Seno y coseno', latex: '\\sin\\left(x\\right);\\; \\cos\\left(x\\right)' },
  { label: 'Circunferencia', latex: 'x^{2} + y^{2} = 9' },
];

interface GrapherTabProps {
  initialExpr?: string;
}

export function GrapherTab({ initialExpr }: GrapherTabProps) {
  const theme = useAppStore((s) => s.theme);
  const [latexInput, setLatexInput] = useState(
    initialExpr ? exprToLatex(initialExpr) : 'x^{2} - 4;\\; \\sin\\left(x\\right) \\cdot 3'
  );
  const [range, setRange] = useState({ xMin: -10, xMax: 10, yMin: -6, yMax: 6 });
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canvasTick, setCanvasTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; orig: typeof range } | null>(
    null
  );
  const pinchRef = useRef<{ dist: number; orig: typeof range } | null>(null);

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
    const ro = new ResizeObserver(() => {
      setCanvasTick((t) => t + 1);
    });
    ro.observe(canvas);
    return () => ro.disconnect();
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

  const asciiInput = latexToAsciiMath(latexInput);
  const activeExpressions = asciiInput
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 680;
    const height = canvas.clientHeight || 380;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = theme === 'dark';
    ctx.fillStyle = isDark ? '#1c1c1e' : '#ffffff';
    ctx.fillRect(0, 0, width, height);

    const { xMin, xMax, yMin, yMax } = range;
    const toCanvasX = (x: number) => ((x - xMin) / (xMax - xMin)) * width;
    const toCanvasY = (y: number) => height - ((y - yMin) / (yMax - yMin)) * height;

    const xSpan = xMax - xMin;
    const step = Math.pow(10, Math.floor(Math.log10(xSpan / 6)));
    const niceStep = xSpan / step > 12 ? step * 2 : step;

    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1;
    ctx.font = '11px ui-monospace, "SF Mono", "JetBrains Mono", monospace';
    ctx.fillStyle = isDark ? '#98989d' : '#6e6e73';

    for (let x = Math.ceil(xMin / niceStep) * niceStep; x <= xMax; x += niceStep) {
      const px = toCanvasX(x);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
      if (Math.abs(x) > 1e-9) {
        ctx.fillText(
          parseFloat(x.toFixed(2)).toString(),
          px + 3,
          Math.min(Math.max(toCanvasY(0) + 14, 14), height - 6)
        );
      }
    }

    for (let y = Math.ceil(yMin / niceStep) * niceStep; y <= yMax; y += niceStep) {
      const py = toCanvasY(y);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();
      if (Math.abs(y) > 1e-9) {
        ctx.fillText(
          parseFloat(y.toFixed(2)).toString(),
          Math.min(Math.max(toCanvasX(0) + 5, 6), width - 34),
          py - 3
        );
      }
    }

    ctx.strokeStyle = isDark ? '#52525b' : '#a1a1aa';
    ctx.lineWidth = 1.5;
    if (xMin <= 0 && xMax >= 0) {
      const px = toCanvasX(0);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
    }
    if (yMin <= 0 && yMax >= 0) {
      const py = toCanvasY(0);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();
    }

    let parseErr: string | null = null;

    activeExpressions.forEach((rawPart, idx) => {
      const color = CURVE_COLORS[idx % CURVE_COLORS.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.25;

      try {
        const explicitPrefix = /^(?:y|f\s*\*?\s*\(\s*x\s*\))\s*=\s*/i;
        const cleaned = rawPart.replace(explicitPrefix, '');
        const isImplicit = rawPart.includes('=') && !explicitPrefix.test(rawPart);

        if (isImplicit) {
          const [lhs, rhs] = rawPart.split('=');
          const compiled = math.compile(`(${lhs}) - (${rhs})`);
          const cols = 120;
          const rows = 80;
          const dx = (xMax - xMin) / cols;
          const dy = (yMax - yMin) / rows;
          const grid: number[][] = [];
          for (let r = 0; r <= rows; r++) {
            const row: number[] = [];
            const y = yMin + r * dy;
            for (let c = 0; c <= cols; c++) {
              const x = xMin + c * dx;
              const val = Number(compiled.evaluate({ x, X: x, y, Y: y }));
              row.push(Number.isFinite(val) ? val : NaN);
            }
            grid.push(row);
          }

          ctx.beginPath();
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const v00 = grid[r][c];
              const v10 = grid[r][c + 1];
              const v01 = grid[r + 1][c];
              const v11 = grid[r + 1][c + 1];
              if ([v00, v10, v01, v11].some((v) => Number.isNaN(v))) continue;

              const pts: Array<[number, number]> = [];
              const x0 = xMin + c * dx;
              const y0 = yMin + r * dy;
              if ((v00 > 0) !== (v10 > 0)) pts.push([x0 + (dx * v00) / (v00 - v10), y0]);
              if ((v10 > 0) !== (v11 > 0)) pts.push([x0 + dx, y0 + (dy * v10) / (v10 - v11)]);
              if ((v01 > 0) !== (v11 > 0)) pts.push([x0 + (dx * v01) / (v01 - v11), y0 + dy]);
              if ((v00 > 0) !== (v01 > 0)) pts.push([x0, y0 + (dy * v00) / (v00 - v01)]);
              if (pts.length >= 2) {
                ctx.moveTo(toCanvasX(pts[0][0]), toCanvasY(pts[0][1]));
                ctx.lineTo(toCanvasX(pts[1][0]), toCanvasY(pts[1][1]));
              }
            }
          }
          ctx.stroke();
        } else {
          const compiled = math.compile(cleaned);
          const samples = width * 2;
          ctx.beginPath();
          let penDown = false;
          let prevY = 0;
          let plottedPoints = 0;
          let lastEvalErr: string | null = null;

          for (let i = 0; i <= samples; i++) {
            const x = xMin + (i / samples) * (xMax - xMin);
            let y: number;
            try {
              y = Number(compiled.evaluate({ x, X: x }));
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
            parseErr = `No se pudo evaluar "${rawPart}": ${lastEvalErr}`;
          }
        }
      } catch {
        parseErr = `No se pudo graficar: "${rawPart}"`;
      }
    });

    setError(parseErr);
  }, [asciiInput, range, theme, canvasTick]);

  const zoom = (factor: number) => {
    setRange((r) => {
      const cx = (r.xMin + r.xMax) / 2;
      const cy = (r.yMin + r.yMax) / 2;
      const hx = ((r.xMax - r.xMin) / 2) * factor;
      const hy = ((r.yMax - r.yMin) / 2) * factor;
      return { xMin: cx - hx, xMax: cx + hx, yMin: cy - hy, yMax: cy + hy };
    });
  };

  return (
    <Card className="mx-auto max-w-5xl">
      <CardContent className="space-y-3.5 p-4 sm:p-5">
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
              <span className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground cursor-pointer">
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

          {activeExpressions.map((ex, i) => {
            const color = CURVE_COLORS[i % CURVE_COLORS.length];
            const tex = ex.includes('=')
              ? exprToLatex(ex)
              : `f_${i + 1}(x) = ${exprToLatex(ex)}`;
            return (
              <div
                key={`${ex}-${i}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-2.5 text-xs"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <KatexMath tex={tex} />
              </div>
            );
          })}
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
                  setRange({ xMin: cx - hx, xMax: cx + hx, yMin: cy - hy, yMax: cy + hy });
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
              setRange({
                xMin: orig.xMin - dx,
                xMax: orig.xMax - dx,
                yMin: orig.yMin + dy,
                yMax: orig.yMax + dy,
              });
            }}
            onTouchEnd={() => {
              dragRef.current = null;
              pinchRef.current = null;
            }}
            onMouseDown={(e) => {
              dragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                orig: { ...range },
              };
            }}
            onMouseUp={() => {
              dragRef.current = null;
            }}
            onMouseLeave={() => {
              dragRef.current = null;
              setCursorCoords(null);
            }}
            onMouseMove={(e) => {
              const canvas = canvasRef.current;
              if (!canvas) return;
              const rect = canvas.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width;
              const ny = 1 - (e.clientY - rect.top) / rect.height;
              setCursorCoords({
                x: range.xMin + nx * (range.xMax - range.xMin),
                y: range.yMin + ny * (range.yMax - range.yMin),
              });

              if (dragRef.current) {
                const { startX, startY, orig } = dragRef.current;
                const dx = ((e.clientX - startX) / rect.width) * (orig.xMax - orig.xMin);
                const dy = ((e.clientY - startY) / rect.height) * (orig.yMax - orig.yMin);
                setRange({
                  xMin: orig.xMin - dx,
                  xMax: orig.xMax - dx,
                  yMin: orig.yMin + dy,
                  yMax: orig.yMax + dy,
                });
              }
            }}
          />

          {cursorCoords && (
            <div className="pointer-events-none absolute right-3 bottom-3 rounded-[9px] border border-border bg-[var(--bg-menu)] px-2.5 py-1 text-xs text-foreground shadow-[var(--apple-shadow-card)]">
              <KatexMath
                tex={`(${cursorCoords.x.toFixed(2)},\\; ${cursorCoords.y.toFixed(2)})`}
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
