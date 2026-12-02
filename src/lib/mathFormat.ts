/**
 * Lightweight zero-dependency math formatting & safe numeric expression parser.
 * Intentionally avoids importing mathjs (~735 KB) so Physics, Chemistry, and Stats stay ultra-fast.
 */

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

/* -------------------------------------------------------------------------- */
/* Fast, zero-dependency recursive-descent scientific expression evaluator    */
/* Supports +, -, *, /, ^, (), scientific notation (3e8), pi, e, and funcs    */
/* -------------------------------------------------------------------------- */

const SAFE_FUNCS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  ln: Math.log,
  log: Math.log,
  log10: Math.log10,
  log2: Math.log2,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
};

function evalSafeScientificExpr(expr: string): number {
  let pos = 0;
  const len = expr.length;

  const skipSpaces = () => {
    while (pos < len && expr[pos] === ' ') pos++;
  };

  const parseExpr = (): number => {
    let left = parseTerm();
    while (true) {
      skipSpaces();
      const ch = expr[pos];
      if (ch === '+') {
        pos++;
        left += parseTerm();
      } else if (ch === '-') {
        pos++;
        left -= parseTerm();
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (true) {
      skipSpaces();
      const ch = expr[pos];
      if (ch === '*') {
        pos++;
        left *= parsePower();
      } else if (ch === '/') {
        pos++;
        left /= parsePower();
      } else {
        break;
      }
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    skipSpaces();
    if (expr[pos] === '^') {
      pos++;
      return Math.pow(base, parsePower());
    }
    return base;
  };

  const parseUnary = (): number => {
    skipSpaces();
    if (expr[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (expr[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    skipSpaces();
    const ch = expr[pos];

    if (ch === '(') {
      pos++;
      const val = parseExpr();
      skipSpaces();
      if (expr[pos] !== ')') return NaN;
      pos++;
      return val;
    }

    // Number literal (with optional decimal & scientific exponent e.g. 6.022e23, 1.6e-19)
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      const start = pos;
      while (pos < len && ((expr[pos] >= '0' && expr[pos] <= '9') || expr[pos] === '.')) {
        pos++;
      }
      if (pos < len && (expr[pos] === 'e' || expr[pos] === 'E')) {
        const expPos = pos;
        pos++;
        if (expr[pos] === '+' || expr[pos] === '-') pos++;
        const digitsStart = pos;
        while (pos < len && expr[pos] >= '0' && expr[pos] <= '9') pos++;
        if (pos === digitsStart) {
          pos = expPos; // Not a valid exponent, backtrack
        }
      }
      return Number(expr.slice(start, pos));
    }

    // Identifier: constant or function call
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      const start = pos;
      while (
        pos < len &&
        ((expr[pos] >= 'a' && expr[pos] <= 'z') ||
          (expr[pos] >= 'A' && expr[pos] <= 'Z') ||
          (expr[pos] >= '0' && expr[pos] <= '9'))
      ) {
        pos++;
      }
      const ident = expr.slice(start, pos).toLowerCase();
      skipSpaces();
      if (expr[pos] === '(') {
        const fn = SAFE_FUNCS[ident];
        if (!fn) return NaN;
        pos++;
        const arg = parseExpr();
        skipSpaces();
        if (expr[pos] !== ')') return NaN;
        pos++;
        return fn(arg);
      }
      if (ident === 'pi') return Math.PI;
      if (ident === 'e') return Math.E;
      return NaN;
    }

    return NaN;
  };

  const result = parseExpr();
  skipSpaces();
  if (pos !== len) return NaN;
  return result;
}

/**
 * Evaluates a numeric or simple math expression string (like "1/2", "sqrt(2)", "3*10^8")
 * without loading mathjs — fast (~0.01 ms) on all devices.
 */
export function parseNumericOrMath(raw: string): number {
  const trimmed = raw.trim().replace(/,/g, '.');
  if (!trimmed) return NaN;
  const direct = Number(trimmed);
  if (Number.isFinite(direct)) return direct;
  try {
    let ascii = trimmed.includes('\\')
      ? latexToAsciiMath(trimmed)
      : trimmed
          .replace(/×/g, '*')
          .replace(/÷/g, '/')
          .replace(/π/g, 'pi')
          .replace(/√\(/g, 'sqrt(')
          .replace(/−/g, '-');
    // Insert implicit multiplication like 2pi -> 2*pi or 2(3+1) -> 2*(3+1)
    ascii = ascii
      .replace(/\)\s*(?=[a-zA-Z0-9(])/g, ')*')
      .replace(/(?<![a-zA-Z0-9_])(\d+(?:\.\d+)?)(?![eE][+-]?\d)\s*(?=[a-zA-Z(])/g, '$1*');
    const val = evalSafeScientificExpr(ascii);
    return Number.isFinite(val) ? val : NaN;
  } catch {
    return NaN;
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
