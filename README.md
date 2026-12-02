<div align="center">

<img src="public/logo.png" alt="SolverX Logo" width="84" height="84" />

# SolverX

**Diccionario interactivo multilingüe, traductor instantáneo y laboratorio STEM (Matemáticas, Física y Química) 100 % offline-first.**

[![Versión](https://img.shields.io/badge/release-v2.1.1-0071e3?style=flat-square)](https://github.com/JorgeBarrera117/Diccionario-interactivo/releases/latest)
[![Web App](https://img.shields.io/badge/Web%20PWA-GitHub%20Pages-30d158?style=flat-square)](https://jorgebarrera117.github.io/Diccionario-interactivo/)
[![Android](https://img.shields.io/badge/Android-APK%20%26%20AAB-3ddc84?style=flat-square&logo=android&logoColor=white)](https://github.com/JorgeBarrera117/Diccionario-interactivo/releases/latest)
[![Windows](https://img.shields.io/badge/Windows-Setup%20%26%20Portable-0078d4?style=flat-square&logo=windows&logoColor=white)](https://github.com/JorgeBarrera117/Diccionario-interactivo/releases/tag/v2.1.0)
[![Stack](https://img.shields.io/badge/React%2019-TypeScript%20%2B%20Vite%206-61dafb?style=flat-square)](https://react.dev/)

[**Abrir Web App (PWA)**](https://jorgebarrera117.github.io/Diccionario-interactivo/) · [**Descargar Android y Windows**](https://github.com/JorgeBarrera117/Diccionario-interactivo/releases/latest) · [**Historial de cambios**](CHANGELOG.md) · [**Guía de Releases y Firma**](docs/RELEASES.md)

</div>

---

## Descargas oficiales (`v2.1.1` Android / `v2.1.0` Windows)

Todos los ejecutables se distribuyen firmados digitalmente con archivo `SHA256SUMS.txt` en la sección de [Releases de GitHub](https://github.com/JorgeBarrera117/Diccionario-interactivo/releases):

| Plataforma | Archivo | Descripción |
|---|---|---|
| **Web / PWA** | [GitHub Pages](https://jorgebarrera117.github.io/Diccionario-interactivo/) | Instalable como PWA con soporte offline |
| **Android** | `SolverX-2.1.1-android-signed.apk` | Instalador directo firmado (V1/V2/V3) con soporte Android 15/16 |
| **Android (Play)** | `SolverX-2.1.1-android-signed.aab` | Android App Bundle firmado para Google Play |
| **Windows (x64)** | `SolverX-Setup-2.1.0-win-x64.exe` | Instalador NSIS firmado con Authenticode ([v2.1.0](https://github.com/JorgeBarrera117/Diccionario-interactivo/releases/tag/v2.1.0)) |
| **Windows (Portable)** | `SolverX-Portable-2.1.0-win-x64.exe` | Ejecutable portable sin instalación ([v2.1.0](https://github.com/JorgeBarrera117/Diccionario-interactivo/releases/tag/v2.1.0)) |
| **Integridad** | `SHA256SUMS.txt` + `SolverX-Windows-Cert.cer` | Checksums SHA-256 y certificado público de Windows |

---

## Módulos y funcionalidades

### 1. Diccionario Multilingüe (`ES · EN · FR · DE · IT · PT`)
- Definiciones estructuradas por categoría gramatical, transcripción fonética, ejemplos de uso, sinónimos y puente directo al traductor.
- Búsqueda por voz, lectura en voz alta (velocidad y voz configurables), palabra del día, historial reciente, favoritos con caché offline y modo **Flashcards / Repaso**.

### 2. Traductor Instantáneo
- Traducción bidireccional entre 6 idiomas con detección rápida, intercambio en un toque, lectura en voz alta, copia al portapapeles y frases guardadas.

### 3. Laboratorio de Matemáticas
- **Calculadora científica 2D** con editor visual MathLive (fracciones, raíces enésimas, potencias, trigonometría DEG/RAD, conversión decimal ↔ fracción exacta e historial).
- **Álgebra y Cálculo simbólico:** ecuaciones lineales, cuadráticas, multivariable, derivadas e integrales con procedimiento paso a paso y envío directo al graficador.
- **Graficador 2D a 60 fps:** múltiples funciones simultáneas y ecuaciones implícitas (ej. $x^2 + y^2 = 9$), pan/zoom táctil y con rueda, lectura de coordenadas en vivo y exportación a PNG.
- **Matrices (`2×2` y `3×3`):** suma, resta, producto, determinante, transpuesta, inversa y traza con soporte para fracciones.
- **Estadística descriptiva:** media, mediana, moda, varianza, desviación estándar, cuartiles e histograma.

### 4. Laboratorio de Física
- **16 fórmulas interactivas** (Cinemática, Dinámica, Trabajo/Energía, Electromagnetismo, Ondas, Termodinámica y Fluidos) con despeje automático de la incógnita, paso a paso en KaTeX y soporte para expresiones (`1/2`, `3*10^8`, `sqrt(2)`).
- **Lector de problemas (NLP):** extrae datos desde enunciados en español y selecciona la fórmula automáticamente.
- **Conversor de unidades** y **Constantes universales** con copia rápida.

### 5. Laboratorio de Química
- **Tabla Periódica completa (118 elementos)** en vista de lista por familias y tabla clásica de 18 columnas, con **modal universitario 100 % offline** para cada elemento:
  - **Resumen:** estados de oxidación comunes, configuración abreviada en LaTeX, electrones de valencia, escala visual de electronegatividad de Pauling ($\chi$), 1.ª energía de ionización ($IE_1$), radio atómico, carácter de óxidos y aplicaciones de laboratorio/industria.
  - **Estructura atómica:** diagrama interactivo de **Bohr en SVG**, distribución por capas (`K`–`Q`), números cuánticos del electrón diferencial ($n, l, m_l, m_s$) y configuración completa (Aufbau) vs. abreviada (Kernel).
  - **Propiedades fisicoquímicas:** masa molar (`g/mol` y `u`), estado físico, puntos de fusión/ebullición (`°C` y `K`), densidad, radio (`pm` y `Å`), ionización (`kJ/mol` y `eV`), estructura cristalina y descubrimiento.
  - Navegación contigua (`Z−1` / `Z+1` o teclas `←`/`→`), insignia de radiactividad, copia de ficha técnica e inserción directa en Masa Molar.
- **Masa Molar y Gases Ideales ($PV = nRT$):** análisis porcentual elemental, conversor masa ↔ moles y despeje en vivo.
- **Balanceador de ecuaciones químicas** y **Disoluciones / pH** (molaridad, diluciones $C_1V_1 = C_2V_2$, pH/pOH).

### 6. Ajustes adaptados por plataforma y UX
- **Pantalla independiente de Ajustes** fuera de la navegación principal (`Ctrl+,` / `⌘+,` en PC; botón dedicado + soporte de botón Atrás nativo en Android).
  - **PC / Escritorio:** panel maestro-detalle al estilo Preferencias del Sistema de macOS.
  - **Android / Móvil:** lista agrupada nativa con navegación por subpantallas.
- **Personalización completa:** tema Claro/Oscuro/Sistema, 5 colores de acento, escala tipográfica, precisión decimal, notación científica, unidad angular, síntesis de voz, reducción de movimiento y respaldo/restauración JSON.
- **Paleta de comandos (`Ctrl+K` / `⌘+K`)** para saltar entre módulos, buscar palabras o ejecutar acciones al instante.

---

## Arquitectura y rendimiento

- **Stack:** React 19, TypeScript 5.7, Vite 6, Tailwind CSS 4, Zustand 5, KaTeX, MathLive, Math.js, Capacitor 8 (Android), Electron 45 (Windows) y `vite-plugin-pwa` (Workbox).
- **Optimización multiplataforma:**
  - Arranque ligero: `mathjs` (735 KB), `mathlive` (826 KB) y `cmdk` (51 KB) se cargan únicamente bajo demanda; Física, Química y Estadística utilizan un evaluador científico propio de cero dependencias.
  - Caché LRU en KaTeX, `useDeferredValue` + `content-visibility: auto` en la Tabla Periódica, lienzo de graficación limitado a `dpr <= 2` con `requestAnimationFrame`, fuentes no bloqueantes y superficies sólidas sin `backdrop-blur`.

---

## Desarrollo local

### Requisitos
- Node.js `>= 20` y `npm`
- *(Opcional Android)* JDK 21 y Android SDK
- *(Opcional Windows)* Windows 10/11 para empaquetado NSIS/Portable

### Comandos

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo web
npm run dev

# Compilación de producción (typecheck + Vite + PWA)
npm run build

# Previsualizar build de producción
npm run preview
```

### Compilar binarios nativos

```bash
# Sincronizar y compilar Android (APK + AAB firmados si existe signing/)
npm run build:android

# Compilar Windows (Setup NSIS + Portable firmados si existe signing/)
npm run build:win
```

> Para instrucciones detalladas sobre firma digital, certificados y verificación SHA-256, consulta [docs/RELEASES.md](docs/RELEASES.md).

---

## Licencia y autoría

Desarrollado por **Jorge Barrera** · Repositorio oficial: [JorgeBarrera117/Diccionario-interactivo](https://github.com/JorgeBarrera117/Diccionario-interactivo).
