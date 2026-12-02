export interface PhysicsVarMeta {
  key: string;
  label: string;
  unit: string;
  defaultVal?: number;
}

export interface PhysicsFormula {
  id: string;
  name: string;
  category: string;
  studentHint: string;
  formulaTex: string;
  vars: PhysicsVarMeta[];
  solve: Record<
    string,
    {
      tex: string;
      calc: (vals: Record<string, number>) => number;
    }
  >;
}

const G_CONST = 6.6743e-11;
const K_COULOMB = 8.98755e9;

export const PHYSICS_FORMULAS: PhysicsFormula[] = [
  {
    id: 'mruv-v',
    name: 'Velocidad final (MRUV)',
    category: 'Cinemática',
    studentHint: 'Úsala cuando conoces aceleración constante y tiempo.',
    formulaTex: 'v = u + a \\cdot t',
    vars: [
      { key: 'v', label: 'Velocidad final', unit: 'm/s' },
      { key: 'u', label: 'Velocidad inicial', unit: 'm/s' },
      { key: 'a', label: 'Aceleración', unit: 'm/s²' },
      { key: 't', label: 'Tiempo', unit: 's' },
    ],
    solve: {
      v: { tex: 'v = u + a \\cdot t', calc: (v) => v.u + v.a * v.t },
      u: { tex: 'u = v - a \\cdot t', calc: (v) => v.v - v.a * v.t },
      a: { tex: 'a = \\frac{v - u}{t}', calc: (v) => (v.v - v.u) / v.t },
      t: { tex: 't = \\frac{v - u}{a}', calc: (v) => (v.v - v.u) / v.a },
    },
  },
  {
    id: 'mruv-s',
    name: 'Distancia (MRUV)',
    category: 'Cinemática',
    studentHint: 'Calcula desplazamiento con velocidad inicial, aceleración y tiempo.',
    formulaTex: 's = u \\cdot t + \\frac{1}{2} a \\cdot t^2',
    vars: [
      { key: 's', label: 'Distancia', unit: 'm' },
      { key: 'u', label: 'Vel. inicial', unit: 'm/s' },
      { key: 't', label: 'Tiempo', unit: 's' },
      { key: 'a', label: 'Aceleración', unit: 'm/s²' },
    ],
    solve: {
      s: {
        tex: 's = u \\cdot t + \\frac{1}{2} a \\cdot t^2',
        calc: (v) => v.u * v.t + 0.5 * v.a * v.t ** 2,
      },
      u: {
        tex: 'u = \\frac{s - 0.5 \\cdot a \\cdot t^2}{t}',
        calc: (v) => (v.s - 0.5 * v.a * v.t ** 2) / v.t,
      },
      a: {
        tex: 'a = \\frac{2(s - u \\cdot t)}{t^2}',
        calc: (v) => (2 * (v.s - v.u * v.t)) / v.t ** 2,
      },
      t: {
        tex: 't = \\frac{-u + \\sqrt{u^2 + 2 a s}}{a}',
        calc: (v) => {
          if (Math.abs(v.a) < 1e-12) return v.s / v.u;
          const disc = v.u ** 2 + 2 * v.a * v.s;
          if (disc < 0) return NaN;
          const r1 = (-v.u + Math.sqrt(disc)) / v.a;
          const r2 = (-v.u - Math.sqrt(disc)) / v.a;
          if (r1 >= 0 && r2 >= 0) return Math.min(r1, r2);
          return r1 >= 0 ? r1 : r2;
        },
      },
    },
  },
  {
    id: 'torricelli',
    name: 'Ecuación de Torricelli',
    category: 'Cinemática',
    studentHint: 'Ideal cuando el problema no menciona el tiempo.',
    formulaTex: 'v^2 = u^2 + 2 a \\cdot s',
    vars: [
      { key: 'v', label: 'Velocidad final', unit: 'm/s' },
      { key: 'u', label: 'Vel. inicial', unit: 'm/s' },
      { key: 'a', label: 'Aceleración', unit: 'm/s²' },
      { key: 's', label: 'Distancia', unit: 'm' },
    ],
    solve: {
      v: {
        tex: 'v = \\sqrt{u^2 + 2 a \\cdot s}',
        calc: (v) => Math.sqrt(v.u ** 2 + 2 * v.a * v.s),
      },
      u: {
        tex: 'u = \\sqrt{v^2 - 2 a \\cdot s}',
        calc: (v) => Math.sqrt(v.v ** 2 - 2 * v.a * v.s),
      },
      a: {
        tex: 'a = \\frac{v^2 - u^2}{2s}',
        calc: (v) => (v.v ** 2 - v.u ** 2) / (2 * v.s),
      },
      s: {
        tex: 's = \\frac{v^2 - u^2}{2a}',
        calc: (v) => (v.v ** 2 - v.u ** 2) / (2 * v.a),
      },
    },
  },
  {
    id: 'newton-2',
    name: 'Segunda ley de Newton',
    category: 'Dinámica',
    studentHint: 'Relaciona la fuerza neta con la masa y la aceleración.',
    formulaTex: 'F = m \\cdot a',
    vars: [
      { key: 'F', label: 'Fuerza', unit: 'N' },
      { key: 'm', label: 'Masa', unit: 'kg' },
      { key: 'a', label: 'Aceleración', unit: 'm/s²' },
    ],
    solve: {
      F: { tex: 'F = m \\cdot a', calc: (v) => v.m * v.a },
      m: { tex: 'm = \\frac{F}{a}', calc: (v) => v.F / v.a },
      a: { tex: 'a = \\frac{F}{m}', calc: (v) => v.F / v.m },
    },
  },
  {
    id: 'momentum',
    name: 'Cantidad de movimiento',
    category: 'Dinámica',
    studentHint: 'Momentum lineal para choques y conservación.',
    formulaTex: 'p = m \\cdot v',
    vars: [
      { key: 'p', label: 'Momento lineal', unit: 'kg·m/s' },
      { key: 'm', label: 'Masa', unit: 'kg' },
      { key: 'v', label: 'Velocidad', unit: 'm/s' },
    ],
    solve: {
      p: { tex: 'p = m \\cdot v', calc: (v) => v.m * v.v },
      m: { tex: 'm = \\frac{p}{v}', calc: (v) => v.p / v.v },
      v: { tex: 'v = \\frac{p}{m}', calc: (v) => v.p / v.m },
    },
  },
  {
    id: 'gravity',
    name: 'Gravitación universal',
    category: 'Dinámica',
    studentHint: 'Atracción gravitatoria entre dos masas separadas una distancia r.',
    formulaTex: 'F = G \\frac{m_1 m_2}{r^2}',
    vars: [
      { key: 'F', label: 'Fuerza', unit: 'N' },
      { key: 'm1', label: 'Masa 1', unit: 'kg' },
      { key: 'm2', label: 'Masa 2', unit: 'kg' },
      { key: 'r', label: 'Distancia', unit: 'm' },
    ],
    solve: {
      F: {
        tex: 'F = G \\frac{m_1 m_2}{r^2}',
        calc: (v) => (G_CONST * v.m1 * v.m2) / v.r ** 2,
      },
      r: {
        tex: 'r = \\sqrt{\\frac{G \\cdot m_1 m_2}{F}}',
        calc: (v) => Math.sqrt((G_CONST * v.m1 * v.m2) / v.F),
      },
      m1: {
        tex: 'm_1 = \\frac{F \\cdot r^2}{G \\cdot m_2}',
        calc: (v) => (v.F * v.r ** 2) / (G_CONST * v.m2),
      },
      m2: {
        tex: 'm_2 = \\frac{F \\cdot r^2}{G \\cdot m_1}',
        calc: (v) => (v.F * v.r ** 2) / (G_CONST * v.m1),
      },
    },
  },
  {
    id: 'ke',
    name: 'Energía cinética',
    category: 'Energía',
    studentHint: 'Energía asociada al movimiento de un cuerpo.',
    formulaTex: 'E_k = \\frac{1}{2} m \\cdot v^2',
    vars: [
      { key: 'KE', label: 'Energía cinética', unit: 'J' },
      { key: 'm', label: 'Masa', unit: 'kg' },
      { key: 'v', label: 'Velocidad', unit: 'm/s' },
    ],
    solve: {
      KE: { tex: 'E_k = \\frac{1}{2} m \\cdot v^2', calc: (v) => 0.5 * v.m * v.v ** 2 },
      m: { tex: 'm = \\frac{2 E_k}{v^2}', calc: (v) => (2 * v.KE) / v.v ** 2 },
      v: {
        tex: 'v = \\sqrt{\\frac{2 E_k}{m}}',
        calc: (v) => Math.sqrt((2 * v.KE) / v.m),
      },
    },
  },
  {
    id: 'pe',
    name: 'Energía potencial',
    category: 'Energía',
    studentHint: 'Energía almacenada por la altura h (g = 9.81 m/s² por defecto).',
    formulaTex: 'E_p = m \\cdot g \\cdot h',
    vars: [
      { key: 'PE', label: 'Energía potencial', unit: 'J' },
      { key: 'm', label: 'Masa', unit: 'kg' },
      { key: 'h', label: 'Altura', unit: 'm' },
      { key: 'g', label: 'Gravedad', unit: 'm/s²', defaultVal: 9.81 },
    ],
    solve: {
      PE: {
        tex: 'E_p = m \\cdot g \\cdot h',
        calc: (v) => v.m * (v.g ?? 9.81) * v.h,
      },
      m: {
        tex: 'm = \\frac{E_p}{g \\cdot h}',
        calc: (v) => v.PE / ((v.g ?? 9.81) * v.h),
      },
      h: {
        tex: 'h = \\frac{E_p}{m \\cdot g}',
        calc: (v) => v.PE / (v.m * (v.g ?? 9.81)),
      },
      g: { tex: 'g = \\frac{E_p}{m \\cdot h}', calc: (v) => v.PE / (v.m * v.h) },
    },
  },
  {
    id: 'work',
    name: 'Trabajo mecánico',
    category: 'Energía',
    studentHint: 'Energía transferida al aplicar una fuerza paralela al desplazamiento.',
    formulaTex: 'W = F \\cdot d',
    vars: [
      { key: 'W', label: 'Trabajo', unit: 'J' },
      { key: 'F', label: 'Fuerza', unit: 'N' },
      { key: 'd', label: 'Distancia', unit: 'm' },
    ],
    solve: {
      W: { tex: 'W = F \\cdot d', calc: (v) => v.F * v.d },
      F: { tex: 'F = \\frac{W}{d}', calc: (v) => v.W / v.d },
      d: { tex: 'd = \\frac{W}{F}', calc: (v) => v.W / v.F },
    },
  },
  {
    id: 'ohm',
    name: 'Ley de Ohm',
    category: 'Electricidad',
    studentHint: 'Base de circuitos eléctricos de corriente continua.',
    formulaTex: 'V = I \\cdot R',
    vars: [
      { key: 'V', label: 'Voltaje', unit: 'V' },
      { key: 'I', label: 'Corriente', unit: 'A' },
      { key: 'R', label: 'Resistencia', unit: 'Ω' },
    ],
    solve: {
      V: { tex: 'V = I \\cdot R', calc: (v) => v.I * v.R },
      I: { tex: 'I = \\frac{V}{R}', calc: (v) => v.V / v.R },
      R: { tex: 'R = \\frac{V}{I}', calc: (v) => v.V / v.I },
    },
  },
  {
    id: 'power-elec',
    name: 'Potencia eléctrica',
    category: 'Electricidad',
    studentHint: 'Potencia disipada o consumida en watts (W).',
    formulaTex: 'P = V \\cdot I',
    vars: [
      { key: 'P', label: 'Potencia', unit: 'W' },
      { key: 'V', label: 'Voltaje', unit: 'V' },
      { key: 'I', label: 'Corriente', unit: 'A' },
    ],
    solve: {
      P: { tex: 'P = V \\cdot I', calc: (v) => v.V * v.I },
      V: { tex: 'V = \\frac{P}{I}', calc: (v) => v.P / v.I },
      I: { tex: 'I = \\frac{P}{V}', calc: (v) => v.P / v.V },
    },
  },
  {
    id: 'coulomb',
    name: 'Ley de Coulomb',
    category: 'Electricidad',
    studentHint: 'Fuerza electrostática entre dos cargas puntuales en el vacío.',
    formulaTex: 'F = k \\frac{q_1 q_2}{r^2}',
    vars: [
      { key: 'F', label: 'Fuerza', unit: 'N' },
      { key: 'q1', label: 'Carga 1', unit: 'C' },
      { key: 'q2', label: 'Carga 2', unit: 'C' },
      { key: 'r', label: 'Distancia', unit: 'm' },
    ],
    solve: {
      F: {
        tex: 'F = k \\frac{q_1 q_2}{r^2}',
        calc: (v) => (K_COULOMB * v.q1 * v.q2) / v.r ** 2,
      },
      r: {
        tex: 'r = \\sqrt{\\frac{k \\cdot q_1 q_2}{F}}',
        calc: (v) => Math.sqrt(Math.abs((K_COULOMB * v.q1 * v.q2) / v.F)),
      },
      q1: {
        tex: 'q_1 = \\frac{F \\cdot r^2}{k \\cdot q_2}',
        calc: (v) => (v.F * v.r ** 2) / (K_COULOMB * v.q2),
      },
      q2: {
        tex: 'q_2 = \\frac{F \\cdot r^2}{k \\cdot q_1}',
        calc: (v) => (v.F * v.r ** 2) / (K_COULOMB * v.q1),
      },
    },
  },
  {
    id: 'waves',
    name: 'Velocidad de onda',
    category: 'Ondas',
    studentHint: 'Aplica a sonido, luz y ondas mecánicas.',
    formulaTex: 'v = \\lambda \\cdot f',
    vars: [
      { key: 'v', label: 'Velocidad', unit: 'm/s' },
      { key: 'lambda', label: 'Longitud de onda', unit: 'm' },
      { key: 'f', label: 'Frecuencia', unit: 'Hz' },
    ],
    solve: {
      v: { tex: 'v = \\lambda \\cdot f', calc: (v) => v.lambda * v.f },
      lambda: { tex: '\\lambda = \\frac{v}{f}', calc: (v) => v.v / v.f },
      f: { tex: 'f = \\frac{v}{\\lambda}', calc: (v) => v.v / v.lambda },
    },
  },
  {
    id: 'heat',
    name: 'Calor sensible',
    category: 'Termodinámica',
    studentHint: 'Calor absorbido o cedido al cambiar temperatura (agua c = 4186 J/(kg·K)).',
    formulaTex: 'Q = m \\cdot c \\cdot \\Delta T',
    vars: [
      { key: 'Q', label: 'Calor', unit: 'J' },
      { key: 'm', label: 'Masa', unit: 'kg' },
      { key: 'c', label: 'Calor específico', unit: 'J/(kg·K)', defaultVal: 4186 },
      { key: 'dT', label: 'Cambio de temp.', unit: 'K' },
    ],
    solve: {
      Q: { tex: 'Q = m \\cdot c \\cdot \\Delta T', calc: (v) => v.m * (v.c ?? 4186) * v.dT },
      m: { tex: 'm = \\frac{Q}{c \\cdot \\Delta T}', calc: (v) => v.Q / ((v.c ?? 4186) * v.dT) },
      c: { tex: 'c = \\frac{Q}{m \\cdot \\Delta T}', calc: (v) => v.Q / (v.m * v.dT) },
      dT: { tex: '\\Delta T = \\frac{Q}{m \\cdot c}', calc: (v) => v.Q / (v.m * (v.c ?? 4186)) },
    },
  },
  {
    id: 'density',
    name: 'Densidad',
    category: 'Propiedades',
    studentHint: 'Relación entre masa y volumen de una sustancia.',
    formulaTex: '\\rho = \\frac{m}{v}',
    vars: [
      { key: 'rho', label: 'Densidad', unit: 'kg/m³' },
      { key: 'm', label: 'Masa', unit: 'kg' },
      { key: 'v', label: 'Volumen', unit: 'm³' },
    ],
    solve: {
      rho: { tex: '\\rho = \\frac{m}{v}', calc: (v) => v.m / v.v },
      m: { tex: 'm = \\rho \\cdot v', calc: (v) => v.rho * v.v },
      v: { tex: 'v = \\frac{m}{\\rho}', calc: (v) => v.m / v.rho },
    },
  },
  {
    id: 'pythagoras',
    name: 'Teorema de Pitágoras',
    category: 'Geometría',
    studentHint: 'Para descomponer vectores y triángulos rectángulos.',
    formulaTex: 'c^2 = a^2 + b^2',
    vars: [
      { key: 'c', label: 'Hipotenusa', unit: '' },
      { key: 'a', label: 'Cateto a', unit: '' },
      { key: 'b', label: 'Cateto b', unit: '' },
    ],
    solve: {
      c: { tex: 'c = \\sqrt{a^2 + b^2}', calc: (v) => Math.sqrt(v.a ** 2 + v.b ** 2) },
      a: { tex: 'a = \\sqrt{c^2 - b^2}', calc: (v) => Math.sqrt(v.c ** 2 - v.b ** 2) },
      b: { tex: 'b = \\sqrt{c^2 - a^2}', calc: (v) => Math.sqrt(v.c ** 2 - v.a ** 2) },
    },
  },
];

export function parsePhysicsProblem(rawText: string): {
  formulaIdx: number;
  extracted: Record<string, number>;
  target: string;
} | null {
  const text = rawText.trim().toLowerCase();
  if (!text) return null;

  const extracted: Record<string, number> = {};
  const regexNum =
    /(-?[\d.]+)\s*(m\/s\^?2|m\/s²|m\/s|segundos|s|metros|m|kilos|kg|newtons|n|joules|j|voltios|v|amperios|a|ohmios|ohm|ω|hz|w|watts)(?![a-z0-9²³])/gi;

  let match: RegExpExecArray | null;
  while ((match = regexNum.exec(text)) !== null) {
    const val = parseFloat(match[1]);
    const unit = match[2].toLowerCase();

    if (unit.includes('m/s2') || unit.includes('m/s^2') || unit.includes('m/s²')) {
      extracted.a = val;
    } else if (unit === 'm/s') {
      const ctx = text.substring(Math.max(0, match.index - 25), match.index);
      if (ctx.includes('inicial') || ctx.includes('de ') || ctx.includes('arranca')) {
        extracted.u = val;
      } else if (ctx.includes('final') || ctx.includes('a ') || ctx.includes('alcanza')) {
        extracted.v = val;
      } else if (extracted.u === undefined) {
        extracted.u = val;
      } else {
        extracted.v = val;
      }
    } else if (unit === 's' || unit === 'segundos') {
      extracted.t = val;
    } else if (unit === 'm' || unit === 'metros') {
      if (text.includes('altura')) extracted.h = val;
      else if (text.includes('trabajo') || text.includes('fuerza')) extracted.d = val;
      else if (text.includes('onda')) extracted.lambda = val;
      else extracted.s = val;
    } else if (unit === 'kg' || unit === 'kilos') {
      extracted.m = val;
    } else if (unit === 'n' || unit === 'newtons') {
      extracted.F = val;
    } else if (unit === 'j' || unit === 'joules') {
      if (text.includes('cinetica') || text.includes('cinética')) extracted.KE = val;
      else if (text.includes('potencial')) extracted.PE = val;
      else extracted.W = val;
    } else if (unit === 'v' || unit === 'voltios') {
      extracted.V = val;
    } else if (unit === 'a' || unit === 'amperios') {
      extracted.I = val;
    } else if (unit === 'ohm' || unit === 'ohmios' || unit === 'ω') {
      extracted.R = val;
    } else if (unit === 'hz') {
      extracted.f = val;
    } else if (unit === 'w' || unit === 'watts') {
      extracted.P = val;
    }
  }

  if (text.includes('reposo')) extracted.u = 0;
  if (text.includes('caida libre') || text.includes('caída libre')) {
    extracted.u = 0;
    extracted.a = 9.81;
  }

  let target: string | null = null;
  const triggers = [
    'calcula',
    'calcular',
    'halla',
    'hallar',
    'cual es',
    'cuál es',
    'determina',
    'determinar',
  ];
  for (const w of triggers) {
    const idx = text.indexOf(w);
    if (idx !== -1) {
      const after = text.substring(idx);
      if (after.includes('velocidad final')) target = 'v';
      else if (after.includes('velocidad inicial')) target = 'u';
      else if (after.includes('tiempo')) target = 't';
      else if (after.includes('aceleracion') || after.includes('aceleración')) target = 'a';
      else if (after.includes('distancia')) target = 's';
      else if (after.includes('fuerza')) target = 'F';
      else if (after.includes('masa')) target = 'm';
      else if (after.includes('cinetica') || after.includes('cinética')) target = 'KE';
      else if (after.includes('potencial')) target = 'PE';
      else if (after.includes('trabajo')) target = 'W';
      else if (after.includes('voltaje')) target = 'V';
      else if (after.includes('corriente')) target = 'I';
      else if (after.includes('resistencia')) target = 'R';
      else if (after.includes('potencia')) target = 'P';
      else if (after.includes('frecuencia')) target = 'f';
    }
  }

  let bestIdx = -1;
  let bestScore = -1;
  let bestTarget = target;

  PHYSICS_FORMULAS.forEach((f, idx) => {
    const keys = f.vars.map((v) => v.key);
    if (target && !keys.includes(target)) return;

    let score = 0;
    let missing = 0;
    for (const k of keys) {
      if (extracted[k] !== undefined) score++;
      else if (k === 'g') {
        extracted.g = 9.81;
        score++;
      } else if (k !== target) {
        missing++;
      }
    }

    if (missing === 0 || (missing === 1 && !target)) {
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
        bestTarget = target ?? keys.find((k) => extracted[k] === undefined) ?? null;
      }
    }
  });

  if (bestIdx === -1 || !bestTarget) return null;
  return { formulaIdx: bestIdx, extracted, target: bestTarget };
}
