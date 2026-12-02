# Historial de cambios (Changelog)

Todos los cambios relevantes de **SolverX** se documentan en este archivo siguiendo [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Versionado Semántico](https://semver.org/lang/es/).

---

## [2.2.0] — 2026-12-02

### Añadido
- **Nueva app de escritorio Windows con Rust + Tauri v2:**
  - Reducción de peso de **124 MB → ~3 MB** en el instalador NSIS (**41× más ligero**) y de **110 MB → ~5 MB** en el ejecutable portable (**22× más ligero**), con arranque instantáneo y menor consumo de RAM.
  - Motores STEM nativos en Rust (`src-tauri/src/stem.rs`) con pruebas unitarias `cargo test`: evaluador científico, analizador de masa molar de 118 elementos, balanceador químico por eliminación de Gauss con aritmética racional exacta (`i128`) y estadística descriptiva.
  - Detección automática del entorno `Windows · Rust (Tauri v2)` en Ajustes y soporte de compilación móvil preparado en `src-tauri/`.

---

## [2.1.1] — 2026-12-01

### Corregido
- **Android 15/16 (edge-to-edge) y barra de notificaciones:** se aplicaron `WindowInsetsCompat` (`systemBars | displayCutout | ime`) en `MainActivity.java` junto con sincronización nativa de color e iconos claros/oscuros de la barra de estado y navegación al cambiar de tema, evitando que el menú superior se solape con el reloj, notch o notificaciones.
- **PWA móvil (iOS/Android):** añadido `pt-[env(safe-area-inset-top)]` en `Navbar`, encabezado móvil de `SettingsView` y `SidebarDrawer`, más actualización dinámica de `<meta name="theme-color">`.

---

## [2.1.0] — 2026-12-01

### Añadido
- **Modal universitario de detalle elemental (118 elementos)** en **Química → Tabla Periódica**:
  - Base de datos IUPAC/CRC 100 % offline con estados de oxidación, electronegatividad de Pauling, 1.ª energía de ionización (`kJ/mol` y `eV`), radio atómico (`pm` y `Å`), puntos de fusión/ebullición (`°C` y `K`), densidad, estructura cristalina, año de descubrimiento y aplicaciones de laboratorio/industria.
  - Pestañas organizadas (**Resumen**, **Estructura**, **Propiedades**), diagrama interactivo de **Bohr en SVG**, capas electrónicas (`K`–`Q`), números cuánticos del electrón diferencial ($n, l, m_l, m_s$), configuración abreviada y completa en LaTeX, insignia de radiactividad, navegación contigua (`←`/`→` o botones `Z−1`/`Z+1`), copia de ficha técnica y botón directo `+ Usar en Masa Molar`.
- **Ajustes adaptados por plataforma:** vista dividida de 2 paneles estilo macOS en PC/escritorio y lista agrupada con subpantallas + soporte de botón Atrás nativo (`@capacitor/app`) en Android/móvil.
- **Nuevas utilidades transversales:** repaso con Flashcards en Diccionario, exportación de gráficas a PNG, respaldo/restauración JSON, selector de voz TTS, reducción de movimiento y atajos globales (`Ctrl+,`, `Ctrl+K`).
- **Documentación del proyecto:** `README.md`, `CHANGELOG.md` y `docs/RELEASES.md`.

### Mejorado
- **Rendimiento y fluidez multiplataforma:**
  - Evaluador científico propio sin dependencias en `mathFormat.ts`, eliminando la carga de `mathjs` (735 KB) en Física, Química y Estadística.
  - Carga asíncrona de `mathlive` (826 KB) con previsualización instantánea en KaTeX y botones memoizados.
  - División de código para `CommandPalette` (`cmdk`) y subpestañas de Matemáticas, Física y Química con `startTransition` y precarga inteligente al pasar el cursor / en tiempo inactivo.
  - Caché LRU (500 entradas) en `KatexMath` y motor de graficación optimizado a 60 fps (`useMemo`, `dpr <= 2`, `requestAnimationFrame`, malla adaptativa en arrastre y coordenadas monoespaciadas).
  - Búsqueda diferida (`useDeferredValue`), celdas memoizadas y `content-visibility: auto` en la Tabla Periódica.
  - Fuentes web no bloqueantes, `touch-action: manipulation` y chunks separados (`react-vendor`, `ui-vendor`, `katex`, `mathjs`, `mathlive`, `cmdk`).
- **Auditoría UX (14 leyes de UX) y compactación móvil/escritorio:** mayor protagonismo para entradas principales, menos ruido visual y controles compactos sin desbordamiento en pantallas de `360 px`.

### Corregido
- **Menú superior fijo al hacer scroll vertical:** se reemplazó `overflow-x-hidden` por `overflow-x-clip` en los contenedores raíz para restaurar `position: sticky` tanto en la barra principal como en Ajustes.

---

## [2.0.0] — 2026-11-30

### Añadido
- Rediseño integral con superficies sólidas estilo Apple HIG (modo claro/oscuro, sin `backdrop-blur`).
- Pantalla independiente de Ajustes fuera del menú superior e inferior.
- Primeras compilaciones nativas firmadas para **Android** (`.apk`, `.aab`) y **Windows x64** (`Setup.exe`, `Portable.exe`) con `SHA256SUMS.txt`.
- Módulos completos de Diccionario multilingüe, Traductor, Matemáticas (Calculadora 2D, Álgebra, Graficador, Matrices, Estadística), Física (16 fórmulas, lector NLP, conversor y constantes) y Química (Masa molar, gases ideales, balanceador, disoluciones/pH y tabla periódica).
