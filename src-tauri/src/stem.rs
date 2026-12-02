use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Full 118-element IUPAC standard atomic weights (symbol, Spanish name, molar mass g/mol).
const ELEMENTS_118: &[(&str, &str, f64)] = &[
    ("H", "Hidrógeno", 1.008),
    ("He", "Helio", 4.0026),
    ("Li", "Litio", 6.94),
    ("Be", "Berilio", 9.0122),
    ("B", "Boro", 10.81),
    ("C", "Carbono", 12.011),
    ("N", "Nitrógeno", 14.007),
    ("O", "Oxígeno", 15.999),
    ("F", "Flúor", 18.998),
    ("Ne", "Neón", 20.18),
    ("Na", "Sodio", 22.99),
    ("Mg", "Magnesio", 24.305),
    ("Al", "Aluminio", 26.982),
    ("Si", "Silicio", 28.085),
    ("P", "Fósforo", 30.974),
    ("S", "Azufre", 32.06),
    ("Cl", "Cloro", 35.45),
    ("Ar", "Argón", 39.948),
    ("K", "Potasio", 39.098),
    ("Ca", "Calcio", 40.078),
    ("Sc", "Escandio", 44.956),
    ("Ti", "Titanio", 47.867),
    ("V", "Vanadio", 50.942),
    ("Cr", "Cromo", 51.996),
    ("Mn", "Manganeso", 54.938),
    ("Fe", "Hierro", 55.845),
    ("Co", "Cobalto", 58.933),
    ("Ni", "Níquel", 58.693),
    ("Cu", "Cobre", 63.546),
    ("Zn", "Zinc", 65.38),
    ("Ga", "Galio", 69.723),
    ("Ge", "Germanio", 72.63),
    ("As", "Arsénico", 74.922),
    ("Se", "Selenio", 78.971),
    ("Br", "Bromo", 79.904),
    ("Kr", "Kriptón", 83.798),
    ("Rb", "Rubidio", 85.468),
    ("Sr", "Estroncio", 87.62),
    ("Y", "Itrio", 88.906),
    ("Zr", "Circonio", 91.224),
    ("Nb", "Niobio", 92.906),
    ("Mo", "Molibdeno", 95.95),
    ("Tc", "Tecnecio", 98.0),
    ("Ru", "Rutenio", 101.07),
    ("Rh", "Rodio", 102.91),
    ("Pd", "Paladio", 106.42),
    ("Ag", "Plata", 107.87),
    ("Cd", "Cadmio", 112.41),
    ("In", "Indio", 114.82),
    ("Sn", "Estaño", 118.71),
    ("Sb", "Antimonio", 121.76),
    ("Te", "Telurio", 127.6),
    ("I", "Yodo", 126.9),
    ("Xe", "Xenón", 131.29),
    ("Cs", "Cesio", 132.91),
    ("Ba", "Bario", 137.33),
    ("La", "Lantano", 138.91),
    ("Ce", "Cerio", 140.12),
    ("Pr", "Praseodimio", 140.91),
    ("Nd", "Neodimio", 144.24),
    ("Pm", "Prometio", 145.0),
    ("Sm", "Samario", 150.36),
    ("Eu", "Europio", 151.96),
    ("Gd", "Gadolinio", 157.25),
    ("Tb", "Terbio", 158.93),
    ("Dy", "Disprosio", 162.5),
    ("Ho", "Holmio", 164.93),
    ("Er", "Erbio", 167.26),
    ("Tm", "Tulio", 168.93),
    ("Yb", "Iterbio", 173.05),
    ("Lu", "Lutecio", 174.97),
    ("Hf", "Hafnio", 178.49),
    ("Ta", "Tantalio", 180.95),
    ("W", "Wolframio", 183.84),
    ("Re", "Renio", 186.21),
    ("Os", "Osmio", 190.23),
    ("Ir", "Iridio", 192.22),
    ("Pt", "Platino", 195.08),
    ("Au", "Oro", 196.97),
    ("Hg", "Mercurio", 200.59),
    ("Tl", "Talio", 204.38),
    ("Pb", "Plomo", 207.2),
    ("Bi", "Bismuto", 208.98),
    ("Po", "Polonio", 209.0),
    ("At", "Astato", 210.0),
    ("Rn", "Radón", 222.0),
    ("Fr", "Francio", 223.0),
    ("Ra", "Radio", 226.0),
    ("Ac", "Actinio", 227.0),
    ("Th", "Torio", 232.04),
    ("Pa", "Protactinio", 231.04),
    ("U", "Uranio", 238.03),
    ("Np", "Neptunio", 237.0),
    ("Pu", "Plutonio", 244.0),
    ("Am", "Americio", 243.0),
    ("Cm", "Curio", 247.0),
    ("Bk", "Berkelio", 247.0),
    ("Cf", "Californio", 251.0),
    ("Es", "Einstenio", 252.0),
    ("Fm", "Fermio", 257.0),
    ("Md", "Mendelevio", 258.0),
    ("No", "Nobelio", 259.0),
    ("Lr", "Lawrencio", 266.0),
    ("Rf", "Rutherfordio", 267.0),
    ("Db", "Dubnio", 268.0),
    ("Sg", "Seaborgio", 269.0),
    ("Bh", "Bohrio", 270.0),
    ("Hs", "Hasio", 277.0),
    ("Mt", "Meitnerio", 278.0),
    ("Ds", "Darmstatio", 281.0),
    ("Rg", "Roentgenio", 282.0),
    ("Cn", "Copernicio", 285.0),
    ("Nh", "Nihonio", 286.0),
    ("Fl", "Flerovio", 289.0),
    ("Mc", "Moscovio", 290.0),
    ("Lv", "Livermorio", 293.0),
    ("Ts", "Teneso", 294.0),
    ("Og", "Oganesón", 294.0),
];

fn lookup_element(symbol: &str) -> Option<(&'static str, f64)> {
    ELEMENTS_118
        .iter()
        .find(|(sym, _, _)| *sym == symbol)
        .map(|(_, name, mass)| (*name, *mass))
}

/* -------------------------------------------------------------------------- */
/* 1. Safe Recursive-Descent Scientific Expression Evaluator                  */
/* -------------------------------------------------------------------------- */

struct ExprParser<'a> {
    bytes: &'a [u8],
    pos: usize,
}

impl<'a> ExprParser<'a> {
    fn new(input: &'a str) -> Self {
        Self {
            bytes: input.as_bytes(),
            pos: 0,
        }
    }

    fn skip_spaces(&mut self) {
        while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_whitespace() {
            self.pos += 1;
        }
    }

    fn peek(&self) -> Option<u8> {
        self.bytes.get(self.pos).copied()
    }

    fn parse_expr(&mut self) -> Result<f64, String> {
        let mut left = self.parse_term()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some(b'+') => {
                    self.pos += 1;
                    left += self.parse_term()?;
                }
                Some(b'-') => {
                    self.pos += 1;
                    left -= self.parse_term()?;
                }
                _ => break,
            }
        }
        Ok(left)
    }

    fn parse_term(&mut self) -> Result<f64, String> {
        let mut left = self.parse_power()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some(b'*') => {
                    self.pos += 1;
                    left *= self.parse_power()?;
                }
                Some(b'/') => {
                    self.pos += 1;
                    let right = self.parse_power()?;
                    if right == 0.0 {
                        return Err("División entre cero".to_string());
                    }
                    left /= right;
                }
                Some(b'(') | Some(b'a'..=b'z') | Some(b'A'..=b'Z') => {
                    // Implicit multiplication: 2pi, 3(x+1), (2)(3)
                    left *= self.parse_power()?;
                }
                _ => break,
            }
        }
        Ok(left)
    }

    fn parse_power(&mut self) -> Result<f64, String> {
        let base = self.parse_unary()?;
        self.skip_spaces();
        if self.peek() == Some(b'^') {
            self.pos += 1;
            let exp = self.parse_power()?;
            return Ok(base.powf(exp));
        }
        Ok(base)
    }

    fn parse_unary(&mut self) -> Result<f64, String> {
        self.skip_spaces();
        match self.peek() {
            Some(b'+') => {
                self.pos += 1;
                self.parse_unary()
            }
            Some(b'-') => {
                self.pos += 1;
                Ok(-self.parse_unary()?)
            }
            _ => self.parse_primary(),
        }
    }

    fn parse_primary(&mut self) -> Result<f64, String> {
        self.skip_spaces();
        let b = self
            .peek()
            .ok_or_else(|| "Expresión incompleta".to_string())?;

        if b == b'(' {
            self.pos += 1;
            let val = self.parse_expr()?;
            self.skip_spaces();
            if self.peek() != Some(b')') {
                return Err("Falta paréntesis de cierre ')'".to_string());
            }
            self.pos += 1;
            return Ok(val);
        }

        if b.is_ascii_digit() || b == b'.' {
            let start = self.pos;
            while let Some(c) = self.peek() {
                if c.is_ascii_digit() || c == b'.' {
                    self.pos += 1;
                } else {
                    break;
                }
            }
            if matches!(self.peek(), Some(b'e') | Some(b'E')) {
                let saved = self.pos;
                self.pos += 1;
                if matches!(self.peek(), Some(b'+') | Some(b'-')) {
                    self.pos += 1;
                }
                let digits_start = self.pos;
                while matches!(self.peek(), Some(b'0'..=b'9')) {
                    self.pos += 1;
                }
                if self.pos == digits_start {
                    self.pos = saved;
                }
            }
            let slice = std::str::from_utf8(&self.bytes[start..self.pos])
                .map_err(|_| "Número inválido".to_string())?;
            return slice
                .parse::<f64>()
                .map_err(|_| format!("Número inválido: '{slice}'"));
        }

        if b.is_ascii_alphabetic() {
            let start = self.pos;
            while let Some(c) = self.peek() {
                if c.is_ascii_alphanumeric() {
                    self.pos += 1;
                } else {
                    break;
                }
            }
            let ident = std::str::from_utf8(&self.bytes[start..self.pos])
                .map_err(|_| "Identificador inválido".to_string())?
                .to_ascii_lowercase();

            self.skip_spaces();
            if self.peek() == Some(b'(') {
                self.pos += 1;
                let arg = self.parse_expr()?;
                self.skip_spaces();
                if self.peek() != Some(b')') {
                    return Err(format!("Falta ')' tras función '{ident}'"));
                }
                self.pos += 1;
                return match ident.as_str() {
                    "sqrt" => Ok(arg.sqrt()),
                    "cbrt" => Ok(arg.cbrt()),
                    "abs" => Ok(arg.abs()),
                    "sin" => Ok(arg.sin()),
                    "cos" => Ok(arg.cos()),
                    "tan" => Ok(arg.tan()),
                    "asin" => Ok(arg.asin()),
                    "acos" => Ok(arg.acos()),
                    "atan" => Ok(arg.atan()),
                    "ln" | "log" => Ok(arg.ln()),
                    "log10" => Ok(arg.log10()),
                    "log2" => Ok(arg.log2()),
                    "exp" => Ok(arg.exp()),
                    "floor" => Ok(arg.floor()),
                    "ceil" => Ok(arg.ceil()),
                    "round" => Ok(arg.round()),
                    _ => Err(format!("Función desconocida: '{ident}'")),
                };
            }

            return match ident.as_str() {
                "pi" => Ok(std::f64::consts::PI),
                "e" => Ok(std::f64::consts::E),
                _ => Err(format!("Constante desconocida: '{ident}'")),
            };
        }

        Err(format!("Símbolo inesperado: '{}'", b as char))
    }
}

pub fn eval_scientific_expr(raw: &str) -> Result<f64, String> {
    let normalized = raw
        .trim()
        .replace(',', ".")
        .replace('×', "*")
        .replace('÷', "/")
        .replace('−', "-")
        .replace("π", "pi")
        .replace("√(", "sqrt(");

    if normalized.is_empty() {
        return Err("Expresión vacía".to_string());
    }

    let mut parser = ExprParser::new(&normalized);
    let val = parser.parse_expr()?;
    parser.skip_spaces();
    if parser.pos != parser.bytes.len() {
        return Err("Caracteres sobrantes al final de la expresión".to_string());
    }
    if !val.is_finite() {
        return Err("Resultado indefinido o infinito".to_string());
    }
    Ok(val)
}

/* -------------------------------------------------------------------------- */
/* 2. Chemical Formula Parser & Molar Mass Analyzer (118 elements)            */
/* -------------------------------------------------------------------------- */

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ElementBreakdown {
    pub symbol: String,
    pub name: String,
    pub count: u32,
    pub atomic_mass: f64,
    pub subtotal: f64,
    pub percent: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MolarMassResult {
    pub formula: String,
    pub total_mass: f64,
    pub breakdown: Vec<ElementBreakdown>,
}

fn parse_formula_segment(segment: &str) -> Result<BTreeMap<String, u32>, String> {
    let chars: Vec<char> = segment.trim().chars().collect();
    let mut i = 0;

    // Optional leading stoichiometric multiplier for hydrates (e.g. 2H2O)
    let mut leading_mult: u32 = 1;
    let num_start = i;
    while i < chars.len() && chars[i].is_ascii_digit() {
        i += 1;
    }
    if i > num_start {
        leading_mult = chars[num_start..i]
            .iter()
            .collect::<String>()
            .parse::<u32>()
            .map_err(|_| "Multiplicador inicial inválido".to_string())?;
    }

    let mut stack: Vec<BTreeMap<String, u32>> = vec![BTreeMap::new()];

    while i < chars.len() {
        let c = chars[i];
        if c.is_whitespace() {
            i += 1;
            continue;
        }
        if c == '(' || c == '[' {
            stack.push(BTreeMap::new());
            i += 1;
        } else if c == ')' || c == ']' {
            if stack.len() <= 1 {
                return Err("Paréntesis de cierre sin apertura".to_string());
            }
            i += 1;
            let mult = read_number(&chars, &mut i);
            let group = stack.pop().unwrap();
            let top = stack.last_mut().unwrap();
            for (sym, cnt) in group {
                *top.entry(sym).or_insert(0) += cnt * mult;
            }
        } else if c.is_ascii_uppercase() {
            let mut sym = String::new();
            sym.push(c);
            i += 1;
            if i < chars.len() && chars[i].is_ascii_lowercase() {
                sym.push(chars[i]);
                i += 1;
            }
            if lookup_element(&sym).is_none() {
                return Err(format!("Elemento desconocido: '{sym}'"));
            }
            let mult = read_number(&chars, &mut i);
            let top = stack.last_mut().unwrap();
            *top.entry(sym).or_insert(0) += mult;
        } else {
            return Err(format!("Carácter no reconocido en fórmula: '{c}'"));
        }
    }

    if stack.len() != 1 {
        return Err("Falta cerrar un paréntesis en la fórmula".to_string());
    }

    let mut counts = stack.pop().unwrap();
    if leading_mult > 1 {
        for val in counts.values_mut() {
            *val *= leading_mult;
        }
    }
    Ok(counts)
}

fn read_number(chars: &[char], i: &mut usize) -> u32 {
    let start = *i;
    while *i < chars.len() && chars[*i].is_ascii_digit() {
        *i += 1;
    }
    if *i == start {
        1
    } else {
        chars[start..*i]
            .iter()
            .collect::<String>()
            .parse::<u32>()
            .unwrap_or(1)
    }
}

pub fn parse_chemical_formula(formula: &str) -> Result<BTreeMap<String, u32>, String> {
    let clean = formula.trim();
    if clean.is_empty() {
        return Err("Fórmula vacía".to_string());
    }

    let mut total: BTreeMap<String, u32> = BTreeMap::new();
    for segment in clean.split(['*', '·']) {
        let seg = segment.trim();
        if seg.is_empty() {
            continue;
        }
        let part = parse_formula_segment(seg)?;
        for (sym, cnt) in part {
            *total.entry(sym).or_insert(0) += cnt;
        }
    }

    if total.is_empty() {
        return Err("No se reconocieron elementos válidos".to_string());
    }
    Ok(total)
}

pub fn analyze_molar_mass(formula: &str) -> Result<MolarMassResult, String> {
    let counts = parse_chemical_formula(formula)?;
    let mut total_mass = 0.0;
    let mut breakdown = Vec::with_capacity(counts.len());

    for (symbol, count) in counts {
        let (name, atomic_mass) =
            lookup_element(&symbol).ok_or_else(|| format!("Elemento desconocido: '{symbol}'"))?;
        let subtotal = atomic_mass * (count as f64);
        total_mass += subtotal;
        breakdown.push(ElementBreakdown {
            symbol,
            name: name.to_string(),
            count,
            atomic_mass,
            subtotal,
            percent: 0.0,
        });
    }

    for item in &mut breakdown {
        item.percent = (item.subtotal / total_mass) * 100.0;
    }

    Ok(MolarMassResult {
        formula: formula.trim().to_string(),
        total_mass,
        breakdown,
    })
}

/* -------------------------------------------------------------------------- */
/* 3. Exact Rational Gaussian Elimination Chemical Equation Balancer          */
/* -------------------------------------------------------------------------- */

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
struct Frac {
    n: i128,
    d: i128,
}

fn gcd_u128(mut a: u128, mut b: u128) -> u128 {
    while b != 0 {
        let t = a % b;
        a = b;
        b = t;
    }
    a
}

fn lcm_i128(a: i128, b: i128) -> i128 {
    let au = a.unsigned_abs();
    let bu = b.unsigned_abs();
    if au == 0 || bu == 0 {
        return 0;
    }
    ((au / gcd_u128(au, bu)) * bu) as i128
}

impl Frac {
    fn new(mut n: i128, mut d: i128) -> Self {
        if d < 0 {
            n = -n;
            d = -d;
        }
        if n == 0 {
            return Self { n: 0, d: 1 };
        }
        let g = gcd_u128(n.unsigned_abs(), d.unsigned_abs()) as i128;
        Self { n: n / g, d: d / g }
    }

    fn zero() -> Self {
        Self { n: 0, d: 1 }
    }

    fn one() -> Self {
        Self { n: 1, d: 1 }
    }

    fn is_zero(self) -> bool {
        self.n == 0
    }

    fn add(self, other: Self) -> Self {
        Self::new(self.n * other.d + other.n * self.d, self.d * other.d)
    }

    fn sub(self, other: Self) -> Self {
        Self::new(self.n * other.d - other.n * self.d, self.d * other.d)
    }

    fn mul(self, other: Self) -> Self {
        Self::new(self.n * other.n, self.d * other.d)
    }

    fn div(self, other: Self) -> Self {
        Self::new(self.n * other.d, self.d * other.n)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BalancedTerm {
    pub formula: String,
    pub coeff: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BalancedEquation {
    pub reactants: Vec<BalancedTerm>,
    pub products: Vec<BalancedTerm>,
    pub formatted: String,
}

pub fn balance_chemical_equation(equation: &str) -> Result<BalancedEquation, String> {
    let normalized = equation
        .replace("-->", "->")
        .replace('→', "->")
        .replace('=', "->");
    let sides: Vec<&str> = normalized.split("->").collect();
    if sides.len() != 2 {
        return Err("Usa '->' o '=' para separar reactivos y productos (ej. Fe + O2 -> Fe2O3)".to_string());
    }

    let reactants: Vec<String> = sides[0]
        .split('+')
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();
    let products: Vec<String> = sides[1]
        .split('+')
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();

    if reactants.is_empty() || products.is_empty() {
        return Err("Debes incluir al menos un reactivo y un producto".to_string());
    }

    let mut species: Vec<(String, BTreeMap<String, u32>, i128)> = Vec::new();
    let mut elements_set: BTreeMap<String, usize> = BTreeMap::new();

    for r in &reactants {
        let parsed = parse_chemical_formula(r)?;
        for el in parsed.keys() {
            if !elements_set.contains_key(el) {
                let idx = elements_set.len();
                elements_set.insert(el.clone(), idx);
            }
        }
        species.push((r.clone(), parsed, 1));
    }
    for p in &products {
        let parsed = parse_chemical_formula(p)?;
        for el in parsed.keys() {
            if !elements_set.contains_key(el) {
                let idx = elements_set.len();
                elements_set.insert(el.clone(), idx);
            }
        }
        species.push((p.clone(), parsed, -1));
    }

    let num_rows = elements_set.len();
    let num_cols = species.len();
    let mut mat = vec![vec![Frac::zero(); num_cols]; num_rows];

    for (col, (_, counts, sign)) in species.iter().enumerate() {
        for (el, &cnt) in counts {
            let row = elements_set[el];
            mat[row][col] = Frac::new((cnt as i128) * (*sign), 1);
        }
    }

    // Reduced Row Echelon Form (RREF)
    let mut pivot_row = 0;
    let mut pivot_cols = Vec::new();
    for col in 0..num_cols {
        if pivot_row >= num_rows {
            break;
        }
        let mut found = None;
        for r in pivot_row..num_rows {
            if !mat[r][col].is_zero() {
                found = Some(r);
                break;
            }
        }
        let Some(r) = found else { continue };
        mat.swap(pivot_row, r);

        let pivot_val = mat[pivot_row][col];
        for c in col..num_cols {
            mat[pivot_row][c] = mat[pivot_row][c].div(pivot_val);
        }

        for other_r in 0..num_rows {
            if other_r == pivot_row {
                continue;
            }
            let factor = mat[other_r][col];
            if !factor.is_zero() {
                for c in col..num_cols {
                    let sub = factor.mul(mat[pivot_row][c]);
                    mat[other_r][c] = mat[other_r][c].sub(sub);
                }
            }
        }

        pivot_cols.push(col);
        pivot_row += 1;
    }

    let free_cols: Vec<usize> = (0..num_cols).filter(|c| !pivot_cols.contains(c)).collect();
    if free_cols.is_empty() {
        return Err("La ecuación no tiene solución estequiométrica positiva".to_string());
    }

    let mut solution = vec![Frac::zero(); num_cols];
    for &fc in &free_cols {
        solution[fc] = Frac::one();
    }
    for (r, &pc) in pivot_cols.iter().enumerate() {
        let mut sum = Frac::zero();
        for &fc in &free_cols {
            sum = sum.add(mat[r][fc].mul(solution[fc]));
        }
        solution[pc] = Frac::zero().sub(sum);
    }

    let mut common_den: i128 = 1;
    for s in &solution {
        common_den = lcm_i128(common_den, s.d);
    }

    let mut ints: Vec<i128> = solution
        .iter()
        .map(|s| s.n * (common_den / s.d))
        .collect();

    if ints.iter().all(|&v| v < 0) {
        for v in &mut ints {
            *v = -*v;
        }
    }
    if ints.iter().any(|&v| v <= 0) {
        return Err("No se encontraron coeficientes positivos válidos para balancear".to_string());
    }

    let mut g: u128 = 0;
    for &v in &ints {
        g = gcd_u128(g, v.unsigned_abs());
    }
    let coeffs: Vec<u32> = ints.iter().map(|&v| (v.unsigned_abs() / g) as u32).collect();

    let r_len = reactants.len();
    let r_terms: Vec<BalancedTerm> = reactants
        .iter()
        .enumerate()
        .map(|(i, f)| BalancedTerm {
            formula: f.clone(),
            coeff: coeffs[i],
        })
        .collect();
    let p_terms: Vec<BalancedTerm> = products
        .iter()
        .enumerate()
        .map(|(i, f)| BalancedTerm {
            formula: f.clone(),
            coeff: coeffs[r_len + i],
        })
        .collect();

    let fmt_side = |terms: &[BalancedTerm]| {
        terms
            .iter()
            .map(|t| {
                if t.coeff == 1 {
                    t.formula.clone()
                } else {
                    format!("{}{}", t.coeff, t.formula)
                }
            })
            .collect::<Vec<_>>()
            .join(" + ")
    };

    let formatted = format!("{} -> {}", fmt_side(&r_terms), fmt_side(&p_terms));
    Ok(BalancedEquation {
        reactants: r_terms,
        products: p_terms,
        formatted,
    })
}

/* -------------------------------------------------------------------------- */
/* 4. Descriptive Statistics Engine                                           */
/* -------------------------------------------------------------------------- */

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StatsResult {
    pub count: usize,
    pub sum: f64,
    pub mean: f64,
    pub median: f64,
    pub min: f64,
    pub max: f64,
    pub range: f64,
    pub variance_sample: f64,
    pub std_dev_sample: f64,
    pub variance_pop: f64,
    pub std_dev_pop: f64,
}

pub fn compute_statistics(values: &[f64]) -> Result<StatsResult, String> {
    if values.is_empty() {
        return Err("Ingresa al menos un dato numérico".to_string());
    }
    if values.iter().any(|v| !v.is_finite()) {
        return Err("Los datos contienen valores no finitos".to_string());
    }

    let mut sorted = values.to_vec();
    sorted.sort_by(|a, b| a.total_cmp(b));

    let count = sorted.len();
    let sum: f64 = sorted.iter().sum();
    let mean = sum / (count as f64);
    let median = if count % 2 == 1 {
        sorted[count / 2]
    } else {
        (sorted[count / 2 - 1] + sorted[count / 2]) / 2.0
    };
    let min = sorted[0];
    let max = sorted[count - 1];
    let sq_sum: f64 = sorted.iter().map(|v| (v - mean).powi(2)).sum();
    let variance_pop = sq_sum / (count as f64);
    let variance_sample = if count > 1 {
        sq_sum / ((count - 1) as f64)
    } else {
        0.0
    };

    Ok(StatsResult {
        count,
        sum,
        mean,
        median,
        min,
        max,
        range: max - min,
        variance_sample,
        std_dev_sample: variance_sample.sqrt(),
        variance_pop,
        std_dev_pop: variance_pop.sqrt(),
    })
}

/* -------------------------------------------------------------------------- */
/* Unit Tests (`cargo test`)                                                  */
/* -------------------------------------------------------------------------- */

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn eval_basic_and_scientific_math() {
        assert!((eval_scientific_expr("1/2 + 3*10^2").unwrap() - 300.5).abs() < 1e-9);
        assert!((eval_scientific_expr("sqrt(144) + 2^5").unwrap() - 44.0).abs() < 1e-9);
        assert!((eval_scientific_expr("2pi").unwrap() - 2.0 * std::f64::consts::PI).abs() < 1e-9);
        assert!((eval_scientific_expr("log10(100) + ln(e)").unwrap() - 3.0).abs() < 1e-9);
        assert!(eval_scientific_expr("5 / 0").is_err());
    }

    #[test]
    fn molar_mass_glucose_and_hydrates() {
        let glucose = analyze_molar_mass("C6H12O6").unwrap();
        assert!((glucose.total_mass - 180.156).abs() < 0.01);
        assert_eq!(glucose.breakdown.len(), 3);

        let gypsum = analyze_molar_mass("CaSO4*2H2O").unwrap();
        assert!((gypsum.total_mass - 172.168).abs() < 0.05);

        let complex = analyze_molar_mass("K4[Fe(CN)6]").unwrap();
        assert!((complex.total_mass - 368.345).abs() < 0.05);
    }

    #[test]
    fn balance_classic_and_redox_equations() {
        let rust_eq = balance_chemical_equation("Fe + O2 -> Fe2O3").unwrap();
        assert_eq!(rust_eq.formatted, "4Fe + 3O2 -> 2Fe2O3");

        let propane = balance_chemical_equation("C3H8 + O2 -> CO2 + H2O").unwrap();
        assert_eq!(propane.formatted, "C3H8 + 5O2 -> 3CO2 + 4H2O");

        let redox = balance_chemical_equation("KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2").unwrap();
        assert_eq!(redox.formatted, "2KMnO4 + 16HCl -> 2KCl + 2MnCl2 + 8H2O + 5Cl2");

        let acid_base = balance_chemical_equation("Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O").unwrap();
        assert_eq!(acid_base.formatted, "3Ca(OH)2 + 2H3PO4 -> Ca3(PO4)2 + 6H2O");
    }

    #[test]
    fn statistics_calculations() {
        let s = compute_statistics(&[10.0, 20.0, 30.0, 40.0]).unwrap();
        assert_eq!(s.count, 4);
        assert!((s.mean - 25.0).abs() < 1e-9);
        assert!((s.median - 25.0).abs() < 1e-9);
        assert!((s.std_dev_pop - 11.180339887).abs() < 1e-6);
    }
}
