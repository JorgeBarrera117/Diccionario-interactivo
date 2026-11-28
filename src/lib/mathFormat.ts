import * as math from 'mathjs';

/**
 * Formats a number according to user precision & scientific notation settings.
 */
export function formatResultNumber(
  n: number,
  decimals = 4,
  scientific = false
): string {
  if (!Number.isFinite(n)) return '\\text{Indefinido}';
  if (Math.abs(n) < 1e-12) return '0';
  if (
    scientific &&
    (Math.abs(n) >= 1e5 || (Math.abs(n) > 0 && Math.abs(n) < 1e-3))
  ) {
    const [mantissa, exp] = n.toExponential(decimals).split('e');
    const cleanMantissa = parseFloat(mantissa).toString();
    const cleanExp = parseInt(exp, 10);
    return `${cleanMantissa} \\times 10^{${cleanExp}}`;
  }
  if (Number.isInteger(n)) return String(n);
  return parseFloat(n.toFixed(decimals)).toString();
}

/**
 * Converts MathLive / KaTeX LaTeX (including nested \frac, \sqrt[n]{}, exponents,
 * \left/\right, \cdot, \times, \pi, \sin, etc.) into clean ASCII math for mathjs.
 */
export function latexToAsciiMath(rawLatex: string): string {
  let s = rawLatex.trim();
  if (!s) return '';

  // Clean spacing and wrappers
  s = s
    .replace(/\\left/g, '')
    .replace(/\\right/g, '')
    .replace(/\\,/g, ' ')
    .replace(/\\;/g, ' ')
    .replace(/\\!/g, '')
    .replace(/\\quad/g, ' ')
    .replace(/\\placeholder\{\}/g, '')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/\\operatorname\{([^}]*)\}/g, '$1')
    .replace(/\\cdot/g, '*')
    .replace(/\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pi/g, 'pi')
    .replace(/\\infty/g, 'Infinity')
    .replace(/\\ln/g, 'log')
    .replace(/\\log_\{10\}/g, 'log10')
    .replace(/\\log_10/g, 'log10')
    .replace(/\\log/g, 'log10')
    .replace(/\\(sin|cos|tan|asin|acos|atan|abs|exp)/g, '$1')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/');

  // Helper to replace balanced braced commands recursively
  const replaceFrac = (input: string): string => {
    let out = input;
    for (let guard = 0; guard < 15; guard++) {
      const idx = out.indexOf('\\frac');
      if (idx === -1) break;
      const first = extractBraceGroup(out, idx + 5);
      if (!first) break;
      const second = extractBraceGroup(out, first.end);
      if (!second) break;
      out =
        out.slice(0, idx) +
        `((${first.content})/(${second.content}))` +
        out.slice(second.end);
    }
    return out;
  };

  const replaceSqrt = (input: string): string => {
    let out = input;
    for (let guard = 0; guard < 15; guard++) {
      const idx = out.indexOf('\\sqrt');
      if (idx === -1) break;
      let cursor = idx + 5;
      while (out[cursor] === ' ') cursor++;
      let rootDegree: string | null = null;
      if (out[cursor] === '[') {
        const closeBracket = out.indexOf(']', cursor);
        if (closeBracket !== -1) {
          rootDegree = out.slice(cursor + 1, closeBracket);
          cursor = closeBracket + 1;
        }
      }
      const group = extractBraceGroup(out, cursor);
      if (!group) break;
      const replacement = rootDegree
        ? `((${group.content})^(1/(${rootDegree})))`
        : `sqrt(${group.content})`;
      out = out.slice(0, idx) + replacement + out.slice(group.end);
    }
    return out;
  };

  s = replaceFrac(s);
  s = replaceSqrt(s);

  // Absolute value |...|
  s = s.replace(/\|([^|]+)\|/g, 'abs($1)');

  // Replace braced exponents ^{...} -> ^(...)
  for (let guard = 0; guard < 20; guard++) {
    const idx = s.indexOf('^{');
    if (idx === -1) break;
    const grp = extractBraceGroup(s, idx + 1);
    if (!grp) break;
    s = s.slice(0, idx) + `^(${grp.content})` + s.slice(grp.end);
  }

  // Remaining braces to parens (e.g. \sin{x})
  s = s.replace(/\{/g, '(').replace(/\}/g, ')');

  // Fix implicit function args like sin x -> sin(x)
  s = s.replace(
    /\b(sin|cos|tan|asin|acos|atan|log10|log|sqrt|abs)\s+([a-zA-Z0-9_.]+)/g,
    '$1($2)'
  );

  // Insert explicit multiplication where mathjs requires it:
  // e.g. X^(2) sin(3) -> X^(2)*sin(3), (x+1)(x-1) -> (x+1)*(x-1), 2x -> 2*x, x sin(x) -> x*sin(x)
  // Carefully avoids breaking log10(x) and scientific notation like 1e-5.
  s = s
    .replace(/\)\s*(?=[a-zA-Z0-9(])/g, ')*')
    .replace(/(?<![a-zA-Z0-9_])(\d+(?:\.\d+)?)(?![eE][+-]?\d)\s*(?=[a-zA-Z(])/g, '$1*')
    .replace(
      /\b([a-zA-Z])\s+(?=(?:sin|cos|tan|asin|acos|atan|log10|log|sqrt|abs|exp|pi)\b)/g,
      '$1*'
    )
    .replace(/\b([a-zA-Z])\s*\(/g, '$1*(');

  return s.replace(/\s+/g, ' ').trim();
}

function extractBraceGroup(
  str: string,
  startIdx: number
): { content: string; end: number } | null {
  let i = startIdx;
  while (i < str.length && str[i] === ' ') i++;
  if (str[i] !== '{') return null;
  let depth = 0;
  const contentStart = i + 1;
  for (; i < str.length; i++) {
    if (str[i] === '{') depth++;
    else if (str[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(contentStart, i), end: i + 1 };
      }
    }
  }
  return null;
}

/**
 * Converts MathLive LaTeX for chemical formulas & reactions
 * (e.g. \mathrm{C}_{6}\mathrm{H}_{12}\mathrm{O}_{6}, \mathrm{Fe} + \mathrm{O}_{2} \to \mathrm{Fe}_{2}\mathrm{O}_{3})
 * back to clean formula/reaction text like "C6H12O6" or "Fe + O2 -> Fe2O3".
 */
export function latexToChemText(rawLatex: string): string {
  return rawLatex
    .replace(/\\longrightarrow|\\rightarrow|\\to|→/g, ' -> ')
    .replace(/\\cdot|·/g, '*')
    .replace(/\\left|\\right|\\,|\\;|\\!/g, '')
    .replace(/\\placeholder\{\}/g, '')
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/_\{([^}]*)\}/g, '$1')
    .replace(/_([0-9])/g, '$1')
    .replace(/\{|\}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Evaluates a numeric or simple math expression string (like "1/2", "sqrt(2)", "3*10^8")
 * so students/experts can type fractions, roots, or scientific notation in any numeric input!
 */
export function parseNumericOrMath(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return NaN;
  const direct = Number(trimmed);
  if (Number.isFinite(direct)) return direct;
  try {
    const ascii = trimmed.includes('\\')
      ? latexToAsciiMath(trimmed)
      : trimmed
          .replace(/×/g, '*')
          .replace(/÷/g, '/')
          .replace(/π/g, 'pi')
          .replace(/−/g, '-');
    const val = math.evaluate(ascii);
    return typeof val === 'number' && Number.isFinite(val) ? val : NaN;
  } catch {
    return NaN;
  }
}

/**
 * Safely converts an ASCII math expression or equation (including `=`)
 * into clean KaTeX LaTeX notation for live display.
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

/**
 * Converts a chemical formula like "H2SO4", "Ca(OH)2", or "CaSO4*2H2O"
 * into authentic KaTeX chemical typesetting: \mathrm{CaSO_4 \cdot 2H_2O}
 */
export function chemToLatex(formula: string): string {
  const clean = formula.trim();
  if (!clean) return '';

  const parts = clean.split(/\*|·/);
  const rendered = parts.map((segment, idx) => {
    const seg = segment.trim();
    if (idx > 0) {
      const m = seg.match(/^(\d+)(.*)$/);
      if (m) {
        return `${m[1]}\\,${formatChemSegment(m[2])}`;
      }
    }
    return formatChemSegment(seg);
  });

  return rendered.join(' \\cdot ');
}

function formatChemSegment(seg: string): string {
  return seg.replace(
    /([A-Z][a-z]?|\)|])(\d*)/g,
    (_, token: string, num: string) => {
      const rendered =
        token === ')' || token === ']' ? token : `\\mathrm{${token}}`;
      return num ? `${rendered}_{${num}}` : rendered;
    }
  );
}

/**
 * Converts a physics unit string like "m/s²" or "kg/m³" into clean KaTeX unit notation.
 */
export function unitToLatex(unit: string): string {
  if (!unit) return '';
  const map: Record<string, string> = {
    'm/s': '\\text{m/s}',
    'm/s²': '\\text{m/s}^2',
    'm/s^2': '\\text{m/s}^2',
    s: '\\text{s}',
    m: '\\text{m}',
    kg: '\\text{kg}',
    'kg·m/s': '\\text{kg}\\cdot\\text{m/s}',
    'J/(kg·K)': '\\frac{\\text{J}}{\\text{kg}\\cdot\\text{K}}',
    N: '\\text{N}',
    J: '\\text{J}',
    V: '\\text{V}',
    A: '\\text{A}',
    W: '\\text{W}',
    C: '\\text{C}',
    Hz: '\\text{Hz}',
    'Ω': '\\Omega',
    'kg/m³': '\\text{kg/m}^3',
    'm³': '\\text{m}^3',
    atm: '\\text{atm}',
    L: '\\text{L}',
    mol: '\\text{mol}',
    K: '\\text{K}',
    'g/mol': '\\text{g/mol}',
    g: '\\text{g}',
  };
  return map[unit] ?? `\\text{${unit}}`;
}
