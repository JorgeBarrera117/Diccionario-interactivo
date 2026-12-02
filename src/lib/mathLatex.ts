import * as math from 'mathjs';

/**
 * Safely converts an ASCII math expression or equation (including `=`)
 * into clean KaTeX LaTeX notation for live display.
 * Kept separate from mathFormat.ts so Physics/Chemistry/Stats don't pull 735 KB of mathjs.
 */
export function exprToLatex(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const normalized = trimmed
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/√\(/g, 'sqrt(');

  if (normalized.includes('=')) {
    const parts = normalized.split('=');
    return parts.map((p) => singleExprToLatex(p)).join(' = ');
  }

  return singleExprToLatex(normalized);
}

function singleExprToLatex(expr: string): string {
  const s = expr.trim();
  if (!s) return '\\square';
  try {
    const parsed = math.parse(s);
    return parsed
      .toTex({ parenthesis: 'auto', implicit: 'hide' })
      .replace(/\\cdot/g, ' \\cdot ');
  } catch {
    return s
      .replace(/\*/g, ' \\cdot ')
      .replace(/\bpi\b/g, '\\pi')
      .replace(/sqrt\(/g, '\\sqrt{')
      .replace(/\^([0-9a-zA-Z]+)/g, '^{$1}');
  }
}
