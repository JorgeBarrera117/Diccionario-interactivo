import { ELEMENTS_118 } from './elements118';

export const PERIODIC_TABLE: Record<string, { name: string; mass: number; z: number }> =
  Object.fromEntries(
    ELEMENTS_118.map((e) => [e.symbol, { name: e.name, mass: e.mass, z: e.z }])
  );

export const COMMON_COMPOUNDS: Record<string, string> = {
  agua: 'H2O',
  sal: 'NaCl',
  'sal de mesa': 'NaCl',
  glucosa: 'C6H12O6',
  azucar: 'C12H22O11',
  azúcar: 'C12H22O11',
  sacarosa: 'C12H22O11',
  aspirina: 'C9H8O4',
  bicarbonato: 'NaHCO3',
  amoniaco: 'NH3',
  metano: 'CH4',
  'dioxido de carbono': 'CO2',
  'dióxido de carbono': 'CO2',
  'monoxido de carbono': 'CO',
  'monóxido de carbono': 'CO',
  'acido sulfurico': 'H2SO4',
  'ácido sulfúrico': 'H2SO4',
  'acido clorhidrico': 'HCl',
  'ácido clorhídrico': 'HCl',
  'sosa caustica': 'NaOH',
  'hidroxido de sodio': 'NaOH',
  etanol: 'C2H5OH',
  alcohol: 'C2H5OH',
  'agua oxigenada': 'H2O2',
  ozono: 'O3',
  yeso: 'CaSO4*2H2O',
};

export function formatFormulaSubscripts(formula: string): string {
  const map: Record<string, string> = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
    '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  };
  return formula.replace(/[0-9]/g, (d) => map[d] ?? d);
}

export function resolveFormulaInput(input: string): string {
  const clean = input.trim().toLowerCase();
  if (COMMON_COMPOUNDS[clean]) return COMMON_COMPOUNDS[clean];
  let formula = input.replace(/\s+/g, '');
  if (/^[a-z0-9]+$/.test(formula)) {
    formula = formula.replace(/[a-z]+/g, (m) => m.charAt(0).toUpperCase() + m.slice(1));
  }
  return formula;
}

export function parseChemicalFormula(formula: string): Record<string, number> {
  const [mainPart, hydratePart] = formula.split(/\*|·/);

  function parseSegment(str: string): Record<string, number> {
    const stack: Array<Record<string, number>> = [{}];
    let i = 0;

    while (i < str.length) {
      const ch = str[i];
      if (ch === '(' || ch === '[') {
        stack.push({});
        i++;
      } else if (ch === ')' || ch === ']') {
        const group = stack.pop();
        i++;
        let numStr = '';
        while (i < str.length && /[0-9]/.test(str[i])) {
          numStr += str[i++];
        }
        const mult = numStr ? parseInt(numStr, 10) : 1;
        const parent = stack[stack.length - 1];
        if (group && parent) {
          for (const [el, count] of Object.entries(group)) {
            parent[el] = (parent[el] ?? 0) + count * mult;
          }
        }
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        if (i < str.length && /[a-z]/.test(str[i])) {
          sym += str[i++];
        }
        let numStr = '';
        while (i < str.length && /[0-9]/.test(str[i])) {
          numStr += str[i++];
        }
        const count = numStr ? parseInt(numStr, 10) : 1;
        const top = stack[stack.length - 1];
        top[sym] = (top[sym] ?? 0) + count;
      } else {
        i++;
      }
    }

    return stack[0];
  }

  const total = parseSegment(mainPart);
  if (hydratePart) {
    const trimmed = hydratePart.trim();
    let j = 0;
    let multStr = '';
    while (j < trimmed.length && /[0-9]/.test(trimmed[j])) {
      multStr += trimmed[j++];
    }
    const mult = multStr ? parseInt(multStr, 10) : 1;
    const hyd = parseSegment(trimmed.slice(j));
    for (const [el, count] of Object.entries(hyd)) {
      total[el] = (total[el] ?? 0) + count * mult;
    }
  }

  return total;
}
