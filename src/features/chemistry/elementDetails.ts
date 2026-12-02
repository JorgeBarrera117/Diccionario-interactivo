import type { ChemicalElement, ElementCategory } from './elements118';

export interface ElementScientificData {
  /** Common oxidation states (primary first) */
  ox: string;
  /** Pauling electronegativity (null if unavailable) */
  en: number | null;
  /** 1st ionization energy in kJ/mol */
  ie: number | null;
  /** Empirical/covalent atomic radius in pm */
  rad: number | null;
  /** Melting point in °C */
  mp: number | null;
  /** Boiling point in °C */
  bp: number | null;
  /** Density in g/cm³ (or g/L for gases at STP) */
  density: number | null;
  /** Crystal structure at STP */
  crystal: string;
  /** Discovery year or era */
  year: string;
  /** Key chemistry, lab and industrial applications */
  uses: string;
}

type RawRow = [
  ox: string,
  en: number | null,
  ie: number | null,
  rad: number | null,
  mp: number | null,
  bp: number | null,
  density: number | null,
  crystal: string,
  year: string,
  uses: string,
];

/**
 * Compact verified IUPAC/CRC dataset for all 118 elements (index = Z - 1).
 * Melting/boiling in °C; density in g/cm³ (g/L for gases at 0°C, 1 atm);
 * IE1 in kJ/mol; atomic radius in pm.
 */
const RAW_118: RawRow[] = [
  // 1-10
  ['+1, -1', 2.20, 1312, 31, -259.2, -252.9, 0.0899, 'Hexagonal', '1766', 'Síntesis de amoníaco (Haber-Bosch), hidrogenación orgánica, pilas de combustible y referencia de potencial redox (ENH).'],
  ['0', null, 2372, 28, -272.2, -268.9, 0.1786, 'HCP', '1868', 'Criogenia (imanes de RMN), gas portador en cromatografía de gases (GC) y atmósferas inertes.'],
  ['+1', 0.98, 520, 128, 180.5, 1342, 0.534, 'BCC', '1817', 'Baterías de ion-litio, reactivos organolíticos (n-BuLi) y agente reductor (LiAlH₄) en síntesis orgánica.'],
  ['+2', 1.57, 900, 96, 1287, 2470, 1.85, 'HCP', '1798', 'Ventanas transparentes a rayos X, aleaciones cobre-berilio antichispa y moderador de neutrones.'],
  ['+3', 2.04, 801, 84, 2076, 3927, 2.34, 'Romboédrica', '1808', 'Vidrio de borosilicato (Pyrex), borohidruro de sodio (NaBH₄), ácidos de Lewis (BF₃) y química organoborana.'],
  ['-4, +2, +4', 2.55, 1086, 76, 3550, 4027, 2.267, 'Diamante / Grafito', 'Antigüedad', 'Base de la química orgánica y bioquímica, carbón activado para adsorción, electrodos de grafito y nanomateriales.'],
  ['-3, +3, +5', 3.04, 1402, 71, -210.0, -195.8, 1.251, 'Hexagonal', '1772', 'Atmósfera inerte de laboratorio (N₂), fertilizantes (NH₃, HNO₃), aminoácidos y criogenia con N₂ líquido.'],
  ['-2, -1', 3.44, 1314, 66, -218.8, -183.0, 1.429, 'Cúbica', '1774', 'Agente oxidante universal, combustión, respiración celular, ozonólisis y síntesis de óxidos y peróxidos.'],
  ['-1', 3.98, 1681, 57, -219.7, -188.1, 1.696, 'Cúbica', '1886', 'Polímeros fluorados (PTFE/Teflón), química medicinal (fármacos fluorados), grabado de vidrio con HF y UF₆.'],
  ['0', null, 2081, 58, -248.6, -246.1, 0.900, 'FCC', '1898', 'Láseres de He-Ne, tubos de descarga eléctrica, refrigerante criogénico y lámparas indicadoras.'],
  // 11-20
  ['+1', 0.93, 496, 166, 97.8, 883, 0.968, 'BCC', '1807', 'Base fuerte (NaOH), tampón bicarbonato, secado de disolventes orgánicos y química de electrolitos.'],
  ['+2', 1.31, 738, 141, 650, 1091, 1.738, 'HCP', '1755', 'Reactivos de Grignard (R-MgX), centro activo de la clorofila, cofactor enzimático ATP y agente desecante (MgSO₄).'],
  ['+3', 1.61, 578, 121, 660.3, 2519, 2.70, 'FCC', '1825', 'Catalizador ácido de Lewis (AlCl₃ en Friedel-Crafts), alúmina para cromatografía y aleaciones ligeras.'],
  ['-4, +4', 1.90, 787, 111, 1414, 3265, 2.329, 'Diamante', '1824', 'Semiconductores, gel de sílice (SiO₂) para cromatografía en columna, siliconas y grupos protectores (TMS).'],
  ['-3, +3, +5', 2.19, 1012, 107, 44.2, 280.5, 1.823, 'Ortorrómbica', '1669', 'Ácido fosfórico y tampones fosfato (PBS), ATP/ADN, fertilizantes y ligandos fosfina (PPh₃) en catálisis.'],
  ['-2, +4, +6', 2.58, 1000, 105, 115.2, 444.6, 2.07, 'Ortorrómbica', 'Antigüedad', 'Ácido sulfúrico (H₂SO₄), puentes disulfuro en proteínas, vulcanización de caucho y sulfonación orgánica.'],
  ['-1, +1, +3, +5, +7', 3.16, 1251, 102, -101.5, -34.0, 3.214, 'Ortorrómbica', '1774', 'Desinfección de aguas, ácido clorhídrico (HCl), PVC, disolventes clorados y oxidantes (NaClO).'],
  ['0', null, 1521, 106, -189.4, -185.8, 1.784, 'FCC', '1894', 'Atmósfera inerte de alta pureza para líneas Schlenk, plasma ICP-OES/ICP-MS y soldadura TIG.'],
  ['+1', 0.82, 419, 203, 63.5, 759, 0.89, 'BCC', '1807', 'Oxidantes (KMnO₄, K₂Cr₂O₇), bases fuertes (KOH, t-BuOK), fertilizantes y potencial de membrana celular.'],
  ['+2', 1.00, 590, 176, 842, 1484, 1.55, 'FCC', '1808', 'Desecante (CaCl₂, CaH₂), cemento/cal (CaO, CaCO₃), señalización celular y mineralización ósea.'],
  // 21-30
  ['+3', 1.36, 633, 170, 1541, 2836, 2.985, 'HCP', '1879', 'Aleaciones aeroespaciales Al-Sc y ácido de Lewis tolerante al agua (Sc(OTf)₃) en síntesis orgánica.'],
  ['+2, +3, +4', 1.54, 659, 160, 1668, 3287, 4.506, 'HCP', '1791', 'Dióxido de titanio (TiO₂) fotocatalizador/pigmento, catálisis Ziegler-Natta (TiCl₄) e implantes biocompatibles.'],
  ['+2, +3, +4, +5', 1.63, 651, 153, 1910, 3407, 6.0, 'BCC', '1801', 'Catalizador V₂O₅ en producción de H₂SO₄, baterías redox de vanadio y aceros de alta resistencia.'],
  ['+2, +3, +6', 1.66, 653, 139, 1907, 2671, 7.19, 'BCC', '1797', 'Aceros inoxidables, oxidantes clásicos (CrO₃, PCC, K₂Cr₂O₇) y recubrimientos anticorrosivos.'],
  ['+2, +4, +7', 1.55, 717, 139, 1246, 2061, 7.21, 'Cúbica', '1774', 'Permanganato de potasio (KMnO₄) en titulaciones redox, pilas alcalinas (MnO₂) y fotosistema II.'],
  ['+2, +3', 1.83, 762, 132, 1538, 2862, 7.874, 'BCC', 'Antigüedad', 'Hemoglobina y citocromos, catalizador Haber-Bosch, reactivo de Fenton y metalurgia del acero.'],
  ['+2, +3', 1.88, 760, 126, 1495, 2927, 8.90, 'HCP', '1735', 'Vitamina B₁₂ (cobalamina), cátodos de baterías de litio, catálisis Fischer-Tropsch y pigmentos azules.'],
  ['+2, +3', 1.91, 737, 124, 1455, 2913, 8.908, 'FCC', '1751', 'Níquel Raney para hidrogenación catalítica, química de coordinación, baterías NiMH y aceros inoxidables.'],
  ['+1, +2', 1.90, 745, 132, 1084.6, 2562, 8.96, 'FCC', 'Antigüedad', 'Química clic (CuAAC), reactivos organocúpricos (Gilman), prueba de Fehling/Benedict y conductores eléctricos.'],
  ['+2', 1.65, 906, 122, 419.5, 907, 7.14, 'HCP', '1746', 'Galvanizado anticorrosión, reducción de Clemmensen, reactivos organozinc (Reformatsky) y metaloenzimas.'],
  // 31-40
  ['+3', 1.81, 579, 122, 29.76, 2400, 5.91, 'Ortorrómbica', '1875', 'Semiconductores (GaAs, GaN para LEDs), termómetros de alta temperatura y medicina nuclear (⁶⁸Ga).'],
  ['+2, +4', 2.01, 762, 120, 938.3, 2833, 5.323, 'Diamante', '1886', 'Óptica infrarroja (ventanas ATR en espectroscopía FTIR), fibra óptica y semiconductores.'],
  ['-3, +3, +5', 2.18, 947, 119, 817, 615, 5.727, 'Romboédrica', '1250', 'Semiconductores GaAs, dopaje tipo n en silicio y referencia clásica en toxicología analítica.'],
  ['-2, +4, +6', 2.55, 941, 120, 221, 685, 4.81, 'Hexagonal', '1817', 'Selenocisteína en enzimas antioxidantes, oxidación alílica con SeO₂, fotovoltaica (CIGS) y fotocopiadoras.'],
  ['-1, +1, +5', 2.96, 1140, 120, -7.2, 58.8, 3.1028, 'Ortorrómbica', '1826', 'Prueba de insaturación (agua de bromo), bromación radicalaria (NBS), retardantes de llama y síntesis orgánica.'],
  ['0', null, 1351, 116, -157.4, -153.2, 3.749, 'FCC', '1898', 'Láseres excímeros (KrF), flashes fotográficos de alta intensidad y lámparas especiales.'],
  ['+1', 0.82, 403, 220, 39.3, 688, 1.532, 'BCC', '1861', 'Relojes atómicos de rubidio, condensados de Bose-Einstein, células fotoeléctricas y vidrios especiales.'],
  ['+2', 0.95, 549, 195, 777, 1377, 2.64, 'FCC', '1790', 'Pirotecnia de color rojo intenso, imanes de ferrita de estroncio y relojes ópticos de ultra precisión.'],
  ['+3', 1.22, 600, 190, 1526, 3336, 4.472, 'HCP', '1794', 'Láseres Nd:YAG, superconductores de alta temperatura (YBCO) y fósforos para LEDs blancos.'],
  ['+4', 1.33, 640, 175, 1855, 4409, 6.52, 'HCP', '1789', 'Circonia (ZrO₂) en sensores de oxígeno/odontología, reactivos de Schwartz y recubrimiento nuclear.'],
  // 41-50
  ['+5, +3', 1.60, 652, 164, 2477, 4744, 8.57, 'BCC', '1801', 'Imanes superconductores (NbTi, Nb₃Sn) en resonancia magnética (RMN/MRI) y superaleaciones.'],
  ['+4, +6', 2.16, 684, 154, 2623, 4639, 10.28, 'BCC', '1778', 'Catalizadores de hidrodesulfuración y metátesis (Schrock), cofactor de nitrogenasa y lubricante MoS₂.'],
  ['+4, +7', 1.90, 702, 147, 2157, 4265, 11.0, 'HCP', '1937', 'Primer elemento sintético; el isótopo ⁹⁹ᵐTc es el trazador más usado en medicina nuclear diagnóstica.'],
  ['+3, +4, +8', 2.20, 710, 146, 2334, 4150, 12.45, 'HCP', '1844', 'Catalizadores de metátesis de olefinas (Grubbs), celdas solares sensibilizadas y oxidación con RuO₄.'],
  ['+3, +1', 2.28, 720, 142, 1964, 3695, 12.41, 'FCC', '1803', 'Catalizador de Wilkinson para hidrogenación homogénea y convertidores catalíticos automotrices.'],
  ['+2, +4', 2.20, 804, 139, 1554.9, 2963, 12.023, 'FCC', '1803', 'Acoplamientos cruzados (Suzuki, Heck, Sonogashira), catalizador Pd/C de hidrogenación y purificación de H₂.'],
  ['+1', 1.93, 731, 145, 961.8, 2162, 10.49, 'FCC', 'Antigüedad', 'Valoraciones argentométricas (AgNO₃), prueba de Tollens, máxima conductividad eléctrica y nanopartículas antimicrobianas.'],
  ['+2', 1.69, 868, 144, 321.1, 767, 8.65, 'HCP', '1817', 'Puntos cuánticos (CdSe) en optoelectrónica, paneles solares CdTe y barras de control nuclear.'],
  ['+3', 1.78, 558, 142, 156.6, 2072, 7.31, 'Tetragonal', '1863', 'Óxido de indio y estaño (ITO) para pantallas táctiles, semiconductores InP y soldaduras de bajo punto de fusión.'],
  ['+2, +4', 1.96, 709, 139, 231.9, 2602, 7.265, 'Tetragonal', 'Antigüedad', 'Soldaduras sin plomo, acoplamiento de Stille (organoestaño), reductor SnCl₂ y estabilizantes de polímeros.'],
  // 51-60
  ['-3, +3, +5', 2.05, 834, 139, 630.6, 1587, 6.697, 'Romboédrica', 'Antigüedad', 'Superácidos (SbF₅ + HF), retardantes de llama (Sb₂O₃), semiconductores infrarrojos y aleaciones de plomo.'],
  ['-2, +4, +6', 2.10, 869, 138, 449.5, 988, 6.24, 'Hexagonal', '1782', 'Termoeléctricos (Bi₂Te₃), celdas solares CdTe y aleaciones metalúrgicas de fácil mecanizado.'],
  ['-1, +1, +5, +7', 2.66, 1008, 139, 113.7, 184.3, 4.933, 'Ortorrómbica', '1811', 'Yodometría/titulaciones redox, revelado de placas TLC y almidón (Lugol), hormonas tiroideas y antisépticos.'],
  ['0', 2.60, 1170, 140, -111.8, -108.1, 5.894, 'FCC', '1898', 'Primer gas noble en formar compuestos (XePtF₆, XeF₄), propulsión iónica espacial y lámparas de arco.'],
  ['+1', 0.79, 376, 244, 28.5, 671, 1.93, 'BCC', '1860', 'Definición internacional del segundo (relojes atómicos de ¹³³Cs), base Cs₂CO₃ en síntesis y fluidos de perforación.'],
  ['+2', 0.89, 503, 215, 727, 1845, 3.51, 'BCC', '1808', 'Prueba analítica de sulfatos (BaSO₄ insoluble), medio de contraste radiológico y cerámica piezoeléctrica (BaTiO₃).'],
  ['+3', 1.10, 538, 207, 920, 3464, 6.162, 'DHCP', '1839', 'Catalizadores de craqueo catalítico fluido (FCC) en refinerías, vidrios ópticos de alto índice y baterías NiMH.'],
  ['+3, +4', 1.12, 534, 204, 795, 3443, 6.77, 'FCC', '1803', 'Oxidante de un electrón (CAN: nitrato de cerio y amonio), convertidores catalíticos (CeO₂) y pulido de vidrio.'],
  ['+3', 1.13, 527, 203, 935, 3520, 6.77, 'DHCP', '1885', 'Gafas protectoras de didimio para soplado de vidrio, imanes de alta resistencia y pigmentos cerámicos amarillos.'],
  ['+3', 1.14, 533, 201, 1024, 3074, 7.01, 'DHCP', '1885', 'Imanes permanentes más potentes (Nd₂Fe₁₄B), láseres de estado sólido Nd:YAG y tintado de vidrios.'],
  // 61-70
  ['+3', 1.13, 540, 199, 1042, 3000, 7.26, 'DHCP', '1945', 'Único lantánido radiactivo; baterías nucleares betavoltaicas en miniatura y pinturas luminiscentes.'],
  ['+3, +2', 1.17, 545, 198, 1072, 1794, 7.52, 'Romboédrica', '1879', 'Reductor selectivo de un electrón (SmI₂, reactivo de Kagan), imanes SmCo₅ estables a alta temperatura.'],
  ['+3, +2', 1.20, 547, 198, 826, 1529, 5.244, 'BCC', '1901', 'Fósforos rojos y azules de luminiscencia, tintas antifalsificación en billetes y sondas de fluorescencia.'],
  ['+3', 1.20, 593, 196, 1312, 3273, 7.90, 'HCP', '1880', 'Agentes de contraste paramagnéticos en resonancia magnética (MRI) y refrigeración magnética.'],
  ['+3', 1.20, 566, 194, 1356, 3230, 8.23, 'HCP', '1843', 'Fósforos verdes de alta eficiencia, aleación magnetostrictiva Terfenol-D y sondas luminiscentes.'],
  ['+3', 1.22, 573, 192, 1407, 2562, 8.54, 'HCP', '1886', 'Aditivo en imanes de neodimio para motores eléctricos (aumenta coercitividad térmica) y dosímetros.'],
  ['+3', 1.23, 581, 192, 1461, 2720, 8.79, 'HCP', '1878', 'Mayor momento magnético natural; piezas polares magnéticas y láseres médicos de holmio (Ho:YAG).'],
  ['+3', 1.24, 589, 189, 1529, 2868, 9.066, 'HCP', '1843', 'Amplificadores de fibra óptica (EDFA) en telecomunicaciones, láseres dermatológicos y vidrio rosa.'],
  ['+3', 1.25, 597, 190, 1545, 1950, 9.32, 'HCP', '1879', 'Fuentes portátiles de rayos X (¹⁷⁰Tm) y láseres de fibra de tulio para cirugía mínimamente invasiva.'],
  ['+3, +2', 1.10, 603, 187, 824, 1196, 6.90, 'FCC', '1878', 'Ácido de Lewis Yb(OTf)₃ en química orgánica, láseres de fibra de alta potencia y relojes atómicos ópticos.'],
  // 71-80
  ['+3', 1.27, 524, 187, 1652, 3402, 9.841, 'HCP', '1907', 'Centelleadores en escáneres PET (LSO), catalizadores de polimerización y terapia con ¹⁷⁷Lu.'],
  ['+4', 1.30, 659, 175, 2233, 4603, 13.31, 'HCP', '1923', 'Dieléctricos de alto-κ (HfO₂) en microprocesadores modernos, barras de control nuclear y superaleaciones.'],
  ['+5', 1.50, 761, 170, 3017, 5458, 16.69, 'BCC', '1802', 'Capacitores electrolíticos de alta fiabilidad, equipos químicos resistentes a ácidos e implantes quirúrgicos.'],
  ['+6, +4', 2.36, 770, 162, 3422, 5555, 19.25, 'BCC', '1783', 'Mayor punto de fusión de todos los metales; carburo de wolframio (WC), filamentos y electrodos TIG.'],
  ['+7, +4', 1.90, 760, 151, 3186, 5596, 21.02, 'HCP', '1925', 'Catalizadores de reformado catalítico Pt-Re para gasolinas, superaleaciones de turbinas y termopares.'],
  ['+4, +8', 2.20, 840, 144, 3033, 5012, 22.59, 'HCP', '1803', 'Elemento natural más denso; dihidroxilación sin de alquenos con OsO₄ y tinción en microscopía electrónica.'],
  ['+3, +4', 2.20, 880, 141, 2446, 4428, 22.56, 'FCC', '1803', 'Fotocatalizadores de complejos de Ir(III) en síntesis orgánica y OLEDs, crisoles y bujías resistentes a corrosión.'],
  ['+2, +4', 2.28, 870, 136, 1768.3, 3825, 21.45, 'FCC', '1735', 'Electrodos inertes de electroquímica, cisplatino en oncología, pilas de combustible y catálisis automotriz.'],
  ['+1, +3', 2.54, 890, 136, 1064.2, 2856, 19.30, 'FCC', 'Antigüedad', 'Nanopartículas plasmónicas en biosensores, catálisis homogénea con Au(I), contactos electrónicos y patrones químicos.'],
  ['+1, +2', 2.00, 1007, 132, -38.83, 356.7, 13.534, 'Romboédrica', 'Antigüedad', 'Único metal líquido a 25 °C; electrodos de referencia (calomelanos), polarografía y amalgamas.'],
  // 81-90
  ['+1, +3', 1.62, 589, 145, 304, 1473, 11.85, 'HCP', '1861', 'Detectores infrarrojos, vidrios de bajo punto de fusión y cardiología nuclear con ²⁰¹Tl.'],
  ['+2, +4', 2.33, 716, 146, 327.5, 1749, 11.34, 'FCC', 'Antigüedad', 'Baterías plomo-ácido (Pb/PbO₂/H₂SO₄), blindaje contra radiación gamma/rayos X y perovskitas fotovoltaicas.'],
  ['+3, +5', 2.02, 703, 148, 271.5, 1564, 9.78, 'Romboédrica', '1753', 'Subsalicilato de bismuto farmacéutico, aleaciones fusibles de baja toxicidad y catálisis verde con Bi(III).'],
  ['+2, +4', 2.00, 812, 140, 254, 962, 9.196, 'Cúbica simple', '1898', 'Descubierto por Marie y Pierre Curie; fuentes alfa en eliminadores de estática y generadores térmicos espaciales.'],
  ['-1, +1', 2.20, 899, 150, 302, 337, 6.4, 'FCC (est.)', '1940', 'Halógeno radiactivo más raro de la corteza terrestre; investigado en radioterapia dirigida con ²¹¹At.'],
  ['0', 2.20, 1037, 150, -71, -61.7, 9.73, 'FCC', '1900', 'Gas noble radiactivo procedente del decaimiento del radio; monitoreo de calidad del aire interior.'],
  ['+1', 0.70, 380, 260, 27, 677, 1.87, 'BCC (est.)', '1939', 'Metal alcalino más pesado y altamente radiactivo (vida media máxima 22 min); investigación en espectroscopía atómica.'],
  ['+2', 0.90, 509, 221, 700, 1737, 5.5, 'BCC', '1898', 'Histórico en el estudio de la radiactividad (Curie); terapia oncológica ósea con ²²³Ra.'],
  ['+3', 1.10, 499, 215, 1050, 3198, 10.07, 'FCC', '1899', 'Cabeza de la serie de los actínidos; fuente de neutrones y radioinmunoterapia dirigida (²²⁵Ac).'],
  ['+4', 1.30, 587, 206, 1750, 4788, 11.72, 'FCC', '1828', 'Combustible nuclear fértil alternativo, mantillas incandescentes y datación radiométrica U-Th.'],
  // 91-100
  ['+5, +4', 1.50, 568, 200, 1568, 4027, 15.37, 'Tetragonal', '1913', 'Actínido escaso y altamente radiactivo; geocronología marina (²³¹Pa/²³⁰Th) e investigación nuclear.'],
  ['+6, +4', 1.38, 598, 196, 1132.2, 4131, 19.1, 'Ortorrómbica', '1789', 'Combustible de fisión nuclear (²³⁵U), química del ion uranilo (UO₂²⁺) y datación geológica U-Pb.'],
  ['+5, +4, +6', 1.36, 605, 190, 644, 3902, 20.45, 'Ortorrómbica', '1940', 'Primer elemento transuránico; precursor para producir ²³⁸Pu en misiones espaciales y detectores de neutrones.'],
  ['+4, +3, +6', 1.28, 585, 187, 639.4, 3228, 19.816, 'Monoclínica', '1940', 'Generadores termoeléctricos de radioisótopos (²³⁸Pu en sondas Voyager/Perseverance) y combustible MOX.'],
  ['+3, +4', 1.30, 578, 180, 1176, 2607, 13.69, 'DHCP', '1944', 'Fuente de partículas alfa en detectores de humo domésticos (²⁴¹Am) y calibración de espectrómetros gamma.'],
  ['+3', 1.30, 581, 169, 1345, 3110, 13.51, 'DHCP', '1944', 'Espectrómetros de rayos X por partículas alfa (APXS) en rovers marcianos y fuente térmica espacial.'],
  ['+3, +4', 1.30, 601, 170, 986, 2627, 14.78, 'DHCP', '1949', 'Síntesis de elementos superpesados (como el teneso, Z=117) e investigación química de actínidos.'],
  ['+3', 1.30, 608, 168, 900, 1470, 15.1, 'DHCP', '1950', 'Emisor intenso de neutrones (²⁵²Cf) para arranque de reactores nucleares, análisis de activación y radiografía.'],
  ['+3', 1.30, 619, 165, 860, 996, 8.84, 'FCC', '1952', 'Investigación en química de actínidos pesados y estudio de efectos relativistas en orbitales 5f.'],
  ['+3', 1.30, 627, 167, 1527, null, 9.7, 'FCC (est.)', '1952', 'Elemento sintético más pesado obtenible por captura neutrónica; investigación nuclear básica.'],
  // 101-118
  ['+3, +2', 1.30, 635, 173, 827, null, 10.3, 'FCC (est.)', '1955', 'Nombrado en honor a Dmitri Mendeléyev; estudio de estados divalentes en actínidos tardíos.'],
  ['+2, +3', 1.30, 642, 176, 827, null, 9.9, 'FCC (est.)', '1958', 'A diferencia de otros actínidos, su estado más estable en disolución acuosa es +2 (5f¹⁴ completo).'],
  ['+3', 1.30, 470, 171, 1627, null, 14.4, 'HCP (est.)', '1961', 'Último actínido; clave para estudiar el cierre de la subcapa 5f y el efecto relativista 7p¹.'],
  ['+4', null, 580, 157, 2100, 5500, 17.0, 'HCP (est.)', '1964', 'Primer transactínido; química en fase gaseosa de cloruros y fluoruros análoga a circonio y hafnio.'],
  ['+5', null, 665, 149, null, null, 21.6, 'BCC (est.)', '1967', 'Elemento superpesado del grupo 5; investigación de química de coordinación en escala de átomos individuales.'],
  ['+6', null, 757, 143, null, null, 23.5, 'BCC (est.)', '1974', 'Forma el hexacarbonilo Sg(CO)₆, confirmando su comportamiento homólogo al molibdeno y wolframio.'],
  ['+7', null, 740, 141, null, null, 27.0, 'HCP (est.)', '1981', 'Elemento superpesado del grupo 7; estudiado mediante la volatilidad de su oxicloruro BhO₃Cl.'],
  ['+8', null, 730, 134, null, null, 28.0, 'HCP (est.)', '1984', 'Forma el tetróxido volátil HsO₄, demostrando su similitud química directa con el osmio (OsO₄).'],
  ['+3, +1', null, 800, 129, null, null, 27.0, 'FCC (est.)', '1982', 'Nombrado en honor a Lise Meitner; investigación en física nuclear de elementos superpesados.'],
  ['+2, +4', null, 960, 128, null, null, 26.5, 'BCC (est.)', '1994', 'Elemento sintético del grupo 10; predicciones relativistas sobre análogos del platino.'],
  ['+3, +1', null, 1020, 121, null, null, 22.5, 'BCC (est.)', '1994', 'Homólogo superpesado del oro; investigación teórica de enlaces relativistas en química cuántica.'],
  ['+2, 0', null, 1155, 122, 10, 67, 14.0, 'HCP (est.)', '1996', 'Fuertes efectos relativistas le confieren alta volatilidad (comportamiento casi de gas noble/mercurio).'],
  ['+1, +3', null, 704, 136, 430, 1130, 16.0, 'HCP (est.)', '2004', 'Primer elemento descubierto en Asia (RIKEN, Japón); estudio de efectos espín-órbita en el grupo 13.'],
  ['+2, 0', null, 824, 143, 67, 147, 11.4, 'FCC (est.)', '1998', 'Cercano a la isla de estabilidad nuclear; estudios de adsorción sobre oro revelan carácter casi inerte.'],
  ['+1, +3', null, 538, 162, 400, 1100, 13.5, 'Desconocida', '2003', 'Elemento superpesado del grupo 15; investigación nuclear y predicción de propiedades químicas relativistas.'],
  ['+2, +4', null, 664, 175, 435, 812, 12.9, 'Desconocida', '2000', 'Homólogo más pesado de los calcógenos (grupo 16); investigación en física de núcleos pesados.'],
  ['-1, +1, +3', null, 743, 165, 450, 610, 7.2, 'Desconocida', '2010', 'Halógeno superpesado; cálculos relativistas predicen comportamiento semimetálico por acoplamiento espín-órbita.'],
  ['0, +2, +4', null, 860, 157, 52, 177, 7.2, 'FCC (est.)', '2002', 'Elemento más pesado confirmado (Z=118); los efectos relativistas podrían volverlo sólido semiconductor a 25 °C.'],
];

const NOBLE_CORE_SHELLS: Record<string, number[]> = {
  He: [2],
  Ne: [2, 8],
  Ar: [2, 8, 8],
  Kr: [2, 8, 18, 8],
  Xe: [2, 8, 18, 18, 8],
  Rn: [2, 8, 18, 32, 18, 8],
};

const NOBLE_CORE_CONFIG: Record<string, string> = {
  He: '1s²',
  Ne: '1s² 2s² 2p⁶',
  Ar: '1s² 2s² 2p⁶ 3s² 3p⁶',
  Kr: '1s² 2s² 2p⁶ 3s² 3p⁶ 3d¹⁰ 4s² 4p⁶',
  Xe: '1s² 2s² 2p⁶ 3s² 3p⁶ 3d¹⁰ 4s² 4p⁶ 4d¹⁰ 5s² 5p⁶',
  Rn: '1s² 2s² 2p⁶ 3s² 3p⁶ 3d¹⁰ 4s² 4p⁶ 4d¹⁰ 4f¹⁴ 5s² 5p⁶ 5d¹⁰ 6s² 6p⁶',
};

const SUP_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

function decodeSuperscript(s: string): number {
  const digits = s
    .split('')
    .map((c) => SUP_MAP[c] ?? c)
    .join('');
  return parseInt(digits, 10) || 0;
}

export interface QuantumNumbers {
  n: number;
  l: number;
  lLetter: 's' | 'p' | 'd' | 'f';
  ml: number;
  ms: '+½' | '-½';
}

export interface ComputedElementProfile extends ElementScientificData {
  period: number;
  groupLabel: string;
  block: 's' | 'p' | 'd' | 'f';
  protons: number;
  electrons: number;
  neutrons: number;
  shells: number[];
  valence: number;
  fullConfig: string;
  configLatex: string;
  quantum: QuantumNumbers;
  isRadioactive: boolean;
  oxideNature: string;
}

function getOxideNature(category: ElementCategory): string {
  switch (category) {
    case 'alkali':
    case 'alkaline-earth':
    case 'lanthanide':
    case 'actinide':
      return 'Básico (forma hidróxidos alcalinos)';
    case 'transition':
    case 'post-transition':
      return 'Básico o anfótero (según estado de oxidación)';
    case 'metalloid':
      return 'Anfótero o débilmente ácido';
    case 'nonmetal':
    case 'halogen':
      return 'Ácido (forma oxoácidos con agua)';
    case 'noble-gas':
      return 'Inerte (muy baja reactividad)';
  }
}

export function configToLatex(config: string): string {
  return config
    .replace(/^\[(\w+)\]\s*/, '\\mathrm{[$1]}\\,')
    .replace(/(\d)([spdf])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, n, orb, sup) => {
      const num = decodeSuperscript(sup);
      return `${n}\\mathrm{${orb}}^{${num}}`;
    })
    .replace(/\s+/g, '\\,');
}

export function getElementProfile(el: ChemicalElement): ComputedElementProfile {
  const row = RAW_118[el.z - 1] ?? [
    '—',
    null,
    null,
    null,
    null,
    null,
    null,
    'Desconocida',
    '—',
    'Elemento químico de la tabla periódica.',
  ];

  const period = el.row === 9 ? 6 : el.row === 10 ? 7 : el.row;
  const groupLabel =
    el.category === 'lanthanide'
      ? 'Lantánidos (Grupo 3)'
      : el.category === 'actinide'
        ? 'Actínidos (Grupo 3)'
        : `Grupo ${el.col}`;

  const block: 's' | 'p' | 'd' | 'f' =
    el.category === 'lanthanide' || el.category === 'actinide'
      ? 'f'
      : el.col <= 2 || el.z === 2
        ? 's'
        : el.col >= 13
          ? 'p'
          : 'd';

  // Parse electron shells & full configuration from el.config
  const coreMatch = el.config.match(/^\[(\w+)\]\s*(.*)$/);
  const shells = coreMatch ? [...(NOBLE_CORE_SHELLS[coreMatch[1]] ?? [])] : [];
  const tail = coreMatch ? coreMatch[2] : el.config;
  const fullConfig = coreMatch
    ? `${NOBLE_CORE_CONFIG[coreMatch[1]] ?? ''} ${tail}`.trim()
    : el.config;

  const orbitalRegex = /(\d)([spdf])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g;
  const parsedOrbitals: Array<{ n: number; lLetter: 's' | 'p' | 'd' | 'f'; count: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = orbitalRegex.exec(tail)) !== null) {
    const n = parseInt(m[1], 10);
    const lLetter = m[2] as 's' | 'p' | 'd' | 'f';
    const count = decodeSuperscript(m[3]);
    parsedOrbitals.push({ n, lLetter, count });
    while (shells.length < n) shells.push(0);
    shells[n - 1] += count;
  }

  // Differentiating electron (highest-energy subshell according to block)
  const preferredOrbital =
    [...parsedOrbitals].reverse().find((o) => o.lLetter === block) ??
    parsedOrbitals[parsedOrbitals.length - 1] ?? { n: 1, lLetter: 's' as const, count: 1 };

  const lMap = { s: 0, p: 1, d: 2, f: 3 } as const;
  const lVal = lMap[preferredOrbital.lLetter];
  const orbitalsCount = 2 * lVal + 1;
  const isSecondHalf = preferredOrbital.count > orbitalsCount;
  const posInHalf = isSecondHalf
    ? preferredOrbital.count - orbitalsCount - 1
    : preferredOrbital.count - 1;
  const ml = -lVal + posInHalf;
  const ms: '+½' | '-½' = isSecondHalf ? '-½' : '+½';

  const valence = shells[shells.length - 1] ?? 1;
  const neutrons = Math.max(0, Math.round(el.mass) - el.z);
  const isRadioactive = el.z === 43 || el.z === 61 || el.z >= 84;

  return {
    ox: row[0],
    en: row[1],
    ie: row[2],
    rad: row[3],
    mp: row[4],
    bp: row[5],
    density: row[6],
    crystal: row[7],
    year: row[8],
    uses: row[9],
    period,
    groupLabel,
    block,
    protons: el.z,
    electrons: el.z,
    neutrons,
    shells,
    valence,
    fullConfig,
    configLatex: configToLatex(el.config),
    quantum: {
      n: preferredOrbital.n,
      l: lVal,
      lLetter: preferredOrbital.lLetter,
      ml,
      ms,
    },
    isRadioactive,
    oxideNature: getOxideNature(el.category),
  };
}
