import * as math from 'mathjs';
import { newtonCompute } from '@/services/newton';

export type AlgebraMode =
  | 'solve'
  | 'simplify'
  | 'expand'
  | 'factor'
  | 'derive'
  | 'integrate'
  | 'eval';

export interface StepLine {
  desc: string;
  tex: string;
}

export interface StepBlock {
  num: number;
  title: string;
  steps: StepLine[];
  graphExpr?: string;
}

export interface AlgebraResult {
  summaryTex: string;
  steps: StepBlock[];
  graphExpr?: string;
}

function getVars(expr: string): string[] {
  try {
    const node = math.parse(expr);
    const vars = new Set<string>();
    const mathRecord = math as unknown as Record<string, unknown>;
    node.traverse((n) => {
      if (
        n.type === 'SymbolNode' &&
        'name' in n &&
        typeof n.name === 'string' &&
        !mathRecord[n.name] &&
        n.name !== 'pi' &&
        n.name !== 'e'
      ) {
        vars.add(n.name);
      }
    });
    return Array.from(vars).sort();
  } catch {
    return [];
  }
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatNum(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return parseFloat(n.toFixed(6)).toString();
}

function formatFraction(num: number, den: number): string {
  if (num === 0) return '0';
  if (!Number.isInteger(num) || !Number.isInteger(den)) {
    return formatNum(num / den);
  }
  const g = gcd(num, den);
  const n = num / g;
  const d = Math.abs(den / g);
  const sign = Math.sign(num) * Math.sign(den) < 0 ? '-' : '';
  const absN = Math.abs(n);
  if (d === 1) return `${sign}${absN}`;
  return `${sign}\\frac{${absN}}{${d}}`;
}

function formatTerm(coeff: number, varName: string, isFirst: boolean): string {
  if (coeff === 0) return '';
  const sign = coeff < 0 ? '-' : isFirst ? '' : '+';
  const abs = Math.abs(coeff);
  const numStr = abs === 1 && varName ? '' : formatNum(abs);
  return `${isFirst ? sign : sign === '-' ? ' - ' : ' + '}${numStr}${varName}`;
}

function getSlopeIntercept(
  vName: string,
  otherVName: string,
  nOther: number,
  nC: number,
  d: number
): string {
  if (nOther === 0 && nC === 0) return `${vName} = 0`;
  let p1 = '';
  if (nOther !== 0) {
    const frac = formatFraction(nOther, d);
    if (frac === '1') p1 = otherVName;
    else if (frac === '-1') p1 = `-${otherVName}`;
    else p1 = `${frac}${otherVName}`;
  }
  let p2 = '';
  if (nC !== 0) {
    const frac = formatFraction(nC, d);
    if (!p1) p2 = frac;
    else if (frac.startsWith('-')) p2 = ` - ${frac.slice(1)}`;
    else p2 = ` + ${frac}`;
  }
  return `${vName} = ${p1}${p2}`;
}

function extractCoeffs(exprStr: string, varName: string, degree: 1 | 2) {
  try {
    const f0 = Number(math.evaluate(exprStr, { [varName]: 0 }));
    const f1 = Number(math.evaluate(exprStr, { [varName]: 1 }));
    if (!Number.isFinite(f0) || !Number.isFinite(f1)) return null;
    if (degree === 1) {
      return { a: f1 - f0, b: f0, c: 0 };
    }
    const fn1 = Number(math.evaluate(exprStr, { [varName]: -1 }));
    if (!Number.isFinite(fn1)) return null;
    const a = Math.round(((f1 + fn1 - 2 * f0) / 2) * 1e10) / 1e10;
    const b = Math.round(((f1 - fn1) / 2) * 1e10) / 1e10;
    const c = Math.round(f0 * 1e10) / 1e10;
    return { a, b, c };
  } catch {
    return null;
  }
}

function solveMultivariableLinear(raw: string): AlgebraResult | null {
  const [lRaw, rRaw] = raw.split('=').map((x) => x.trim());
  const expr = `(${lRaw}) - (${rRaw})`;
  const vars = getVars(expr);
  if (vars.length !== 2) return null;
  const [v1, v2] = vars;

  try {
    const c = Number(math.evaluate(expr, { [v1]: 0, [v2]: 0 }));
    const c1 = Number(math.evaluate(expr, { [v1]: 1, [v2]: 0 })) - c;
    const c2 = Number(math.evaluate(expr, { [v1]: 0, [v2]: 1 })) - c;
    const check = Number(math.evaluate(expr, { [v1]: 2, [v2]: -3 }));
    if (Math.abs(check - (c1 * 2 + c2 * -3 + c)) > 1e-8) return null;

    const steps: StepBlock[] = [
      {
        num: 1,
        title: 'Identificar ecuación lineal de dos variables',
        steps: [{ desc: 'Ecuación original:', tex: raw }],
      },
      {
        num: 2,
        title: 'Forma general',
        steps: [
          {
            desc: 'Agrupamos los términos al lado izquierdo:',
            tex: `${formatTerm(c1, v1, true)}${formatTerm(c2, v2, false)}${formatTerm(c, '', false)} = 0`,
          },
        ],
      },
    ];

    const solLines: StepLine[] = [];
    if (c1 !== 0) {
      const f1 = getSlopeIntercept(
        v1,
        v2,
        -c2 * Math.sign(c1),
        -c * Math.sign(c1),
        Math.abs(c1)
      );
      steps.push({
        num: steps.length + 1,
        title: `Despejar ${v1}`,
        steps: [{ desc: `Aislamos ${v1}:`, tex: f1 }],
      });
      solLines.push({ desc: `En función de ${v2}:`, tex: f1 });
    }
    if (c2 !== 0) {
      const f2 = getSlopeIntercept(
        v2,
        v1,
        -c1 * Math.sign(c2),
        -c * Math.sign(c2),
        Math.abs(c2)
      );
      steps.push({
        num: steps.length + 1,
        title: `Despejar ${v2}`,
        steps: [{ desc: `Aislamos ${v2}:`, tex: f2 }],
      });
      solLines.push({ desc: `En función de ${v1}:`, tex: f2 });
    }

    const graphExpr =
      v2 === 'y' && c2 !== 0
        ? `(-${c1}*x - (${c})) / ${c2}`
        : v1 === 'y' && c1 !== 0
          ? `(-${c2}*x - (${c})) / ${c1}`
          : undefined;

    return {
      summaryTex: solLines[solLines.length - 1]?.tex || raw,
      steps,
      graphExpr,
    };
  } catch {
    return null;
  }
}

export async function solveAlgebra(
  mode: AlgebraMode,
  rawInput: string
): Promise<AlgebraResult> {
  const input = rawInput.trim().replace(/π/g, 'pi').replace(/×/g, '*').replace(/÷/g, '/');
  if (!input) {
    throw new Error('Ingresa una expresión o ecuación.');
  }

  if (mode === 'eval') {
    const val = math.evaluate(input);
    const formatted =
      typeof val === 'number' ? formatNum(val) : math.format(val, { precision: 10 });
    return {
      summaryTex: formatted,
      steps: [
        {
          num: 1,
          title: 'Evaluar expresión',
          steps: [
            { desc: 'Expresión ingresada:', tex: input },
            { desc: 'Resultado numérico:', tex: formatted },
          ],
        },
      ],
    };
  }

  if (mode === 'simplify') {
    const simplified = math.simplify(input);
    const tex = simplified.toTex();
    return {
      summaryTex: tex,
      steps: [
        {
          num: 1,
          title: 'Simplificar expresión algebraica',
          steps: [
            { desc: 'Expresión original:', tex: math.parse(input).toTex() },
            { desc: 'Forma simplificada:', tex },
          ],
        },
      ],
    };
  }

  if (mode === 'derive') {
    const vars = getVars(input);
    const targetVar = vars[0] || 'x';
    const deriv = math.derivative(input, targetVar);
    const tex = deriv.toTex();
    return {
      summaryTex: `\\frac{d}{d${targetVar}} = ${tex}`,
      steps: [
        {
          num: 1,
          title: `Derivar respecto a ${targetVar}`,
          steps: [
            { desc: 'Función original:', tex: `f(${targetVar}) = ${math.parse(input).toTex()}` },
            { desc: 'Aplicando reglas de derivación:', tex: `f'(${targetVar}) = ${tex}` },
          ],
        },
      ],
      graphExpr: `${input}; ${deriv.toString()}`,
    };
  }

  if (mode === 'expand') {
    const expanded = math.rationalize(input).toTex();
    return {
      summaryTex: expanded,
      steps: [
        {
          num: 1,
          title: 'Expandir expresión',
          steps: [
            { desc: 'Expresión original:', tex: math.parse(input).toTex() },
            { desc: 'Forma expandida:', tex: expanded },
          ],
        },
      ],
    };
  }

  if (mode === 'factor' || mode === 'integrate') {
    const apiRes = await newtonCompute(mode, input);
    if (!apiRes) {
      throw new Error(
        `No se pudo ${mode === 'factor' ? 'factorizar' : 'integrar'} "${input}" en este momento.`
      );
    }
    const label = mode === 'factor' ? 'Factorización' : 'Integral indefinida';
    const suffix = mode === 'integrate' ? ' + C' : '';
    return {
      summaryTex: `${apiRes}${suffix}`,
      steps: [
        {
          num: 1,
          title: label,
          steps: [
            { desc: 'Expresión ingresada:', tex: input },
            { desc: 'Resultado:', tex: `${apiRes}${suffix}` },
          ],
        },
      ],
    };
  }

  // mode === 'solve'
  const compact = input.replace(/\s+/g, '');
  if (!compact.includes('=')) {
    throw new Error('Para resolver una ecuación incluye el signo "=". Ej: 2x + 5 = 15');
  }

  const [lRaw, rRaw] = compact.split('=');
  if (!lRaw || rRaw === undefined || rRaw === '') {
    throw new Error('La ecuación está incompleta. Verifica ambos lados del "=".');
  }

  const diffExpr = `(${lRaw}) - (${rRaw})`;
  const vars = getVars(diffExpr);

  if (vars.length === 2 && !/\^[2-9]/.test(compact)) {
    const multi = solveMultivariableLinear(input);
    if (multi) return multi;
  }

  const varName = vars[0] || 'x';
  const hasSquare = new RegExp(`${varName}\\^2`).test(compact);
  const hasHigher = new RegExp(`${varName}\\^[3-9]`).test(compact);

  if (hasSquare && !hasHigher) {
    const coeffs = extractCoeffs(diffExpr, varName, 2);
    if (coeffs && coeffs.a !== 0) {
      const { a, b, c } = coeffs;
      const D = b * b - 4 * a * c;
      const steps: StepBlock[] = [
        {
          num: 1,
          title: 'Escribir en forma estándar',
          steps: [
            { desc: 'Ecuación planteada:', tex: `${lRaw} = ${rRaw}` },
            {
              desc: 'Igualamos a cero:',
              tex: `${formatTerm(a, `${varName}^2`, true)}${formatTerm(b, varName, false)}${formatTerm(c, '', false)} = 0`,
            },
          ],
        },
        {
          num: 2,
          title: 'Calcular el discriminante',
          steps: [
            { desc: `Con a = ${formatNum(a)}, b = ${formatNum(b)}, c = ${formatNum(c)}:`, tex: `D = (${formatNum(b)})^2 - 4(${formatNum(a)})(${formatNum(c)}) = ${formatNum(D)}` },
          ],
        },
      ];

      if (D > 0) {
        const sqrtD = Math.sqrt(D);
        const x1 = (-b + sqrtD) / (2 * a);
        const x2 = (-b - sqrtD) / (2 * a);
        const summary = `${varName}_1 = ${formatNum(x1)},\\quad ${varName}_2 = ${formatNum(x2)}`;
        steps.push({
          num: 3,
          title: 'Aplicar fórmula general',
          steps: [
            { desc: 'Dos raíces reales distintas:', tex: `${varName} = \\frac{-(${formatNum(b)}) \\pm \\sqrt{${formatNum(D)}}}{2(${formatNum(a)})}` },
            { desc: 'Soluciones:', tex: summary },
          ],
        });
        return { summaryTex: summary, steps, graphExpr: diffExpr };
      }

      if (D === 0) {
        const x0 = -b / (2 * a);
        const summary = `${varName} = ${formatNum(x0)}`;
        steps.push({
          num: 3,
          title: 'Solución real doble',
          steps: [{ desc: 'Discriminante igual a cero:', tex: summary }],
        });
        return { summaryTex: summary, steps, graphExpr: diffExpr };
      }

      const realPart = -b / (2 * a);
      const imagPart = Math.sqrt(-D) / Math.abs(2 * a);
      const summary = `${varName} = ${formatNum(realPart)} \\pm ${formatNum(imagPart)}i`;
      steps.push({
        num: 3,
        title: 'Soluciones complejas',
        steps: [
          { desc: 'Discriminante negativo (sin raíces reales):', tex: summary },
        ],
      });
      return { summaryTex: summary, steps, graphExpr: diffExpr };
    }
  }

  if (!hasSquare && !hasHigher && vars.length === 1) {
    const coeffs = extractCoeffs(diffExpr, varName, 1);
    if (coeffs && coeffs.a !== 0) {
      const { a, b } = coeffs;
      const sol = -b / a;
      const frac = formatFraction(-b, a);
      const summary = `${varName} = ${frac}${frac.includes('frac') ? ` \\approx ${formatNum(sol)}` : ''}`;
      return {
        summaryTex: summary,
        steps: [
          {
            num: 1,
            title: 'Agrupar términos',
            steps: [
              { desc: 'Ecuación original:', tex: `${lRaw} = ${rRaw}` },
              { desc: 'Reducimos a forma lineal:', tex: `${formatTerm(a, varName, true)}${formatTerm(b, '', false)} = 0` },
            ],
          },
          {
            num: 2,
            title: `Despejar ${varName}`,
            steps: [
              { desc: 'Pasamos el término independiente:', tex: `${formatTerm(a, varName, true)} = ${formatNum(-b)}` },
              { desc: 'Dividimos por el coeficiente:', tex: summary },
            ],
          },
        ],
        graphExpr: diffExpr,
      };
    }
  }

  // Fallback to Newton API zeroes
  const zeroes = await newtonCompute('zeroes', diffExpr);
  if (zeroes) {
    return {
      summaryTex: `${varName} = ${zeroes}`,
      steps: [
        {
          num: 1,
          title: 'Resolución simbólica',
          steps: [
            { desc: 'Ecuación:', tex: `${lRaw} = ${rRaw}` },
            { desc: 'Raíces encontradas:', tex: `${varName} = ${zeroes}` },
          ],
        },
      ],
      graphExpr: diffExpr,
    };
  }

  throw new Error('No se pudo resolver esta ecuación automáticamente.');
}
