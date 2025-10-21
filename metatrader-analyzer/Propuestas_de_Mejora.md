# Propuestas de Mejora · Metatrader Analyzer

Este documento propone mejoras para extender y mejorar el dashboard de análisis de resultados de MetaTrader desde cuatro perspectivas: UI/UX, funcionalidad, análisis y features. Se apoya en la revisión del código actual (React + Vite, Zustand, PapaParse, Recharts) y en los módulos existentes (`src/components/*`, `src/pages/*`, `src/features/*`, `src/services/csv.js`, `src/shared/*`).

## Resumen del estado actual

- Carga de CSV con validación de columnas y normalización de fechas/números (`src/services/csv.js`).
- Filtros por rango de fechas, símbolo, comentario y selección múltiple de estrategias (FilterBar).
- KPIs generales y por estrategia, con tarjetas y severidad configurable (`StrategyKpiCards`, `alerts.js`).
- Visualizaciones: equity, drawdown (underwater), rendimiento mensual, histogramas, correlación, métricas rodantes.
- Tabla de trades con búsqueda/orden y virtualización (`react-virtuoso`).
- Páginas: Dashboard, Resumen, Selección, Gráficos por sección, Trades.
- Herramientas adicionales: Benchmarking por estrategia, Segmentación por sesión, Simulador operativo.

---

## UI/UX

1) Onboarding y carga de archivos
- Arrastrar y soltar (drag & drop) en `Dashboard` con zona dedicada y estados vacíos claros.
- Indicador de progreso y feedback de tamaño/formato al cargar CSV.
- Botón de "Ejemplo" más visible con explicación del dataset (tooltip).
- Detección automática de separadores y codificación; mensaje de error con sugerencia de solución.

2) Filtros y selección
- Presets de fechas guardables en localStorage (además de 7/30 días), con selector rápido.
- Búsqueda avanzada en comentario (p. ej. substring, regex opcional) con ayuda contextual.
- Multi-select de símbolo (actualmente single) para análisis cruzado; chips con conteo.
- Modo "fijar" estrategias (pin) para que permanezcan activas entre rutas.

3) Navegación y layout
- Breadcrumbs y deep-linking consistente para cada gráfico (ruta con parámetros de filtro). 
- Sidebar con badges dinámicos por sección (p. ej. estrategias activas, filtros aplicados).
- Sticky FilterBar en páginas largas y accesos directos con teclado (Ctrl+K para buscar). 

4) Visualizaciones y legibilidad
- Zoom/pan y crosshair en gráficos; selector de ventana (30/60/90 días) en Equity/Underwater.
- Tooltips enriquecidos con agregados (media, mediana) y etiqueta de estrategia/símbolo.
- Paleta de colores accesible y modos alto contraste; mejorar contraste de `neg`/`pos`.
- Skeletons de carga y estados vacíos explícitos en tablas y gráficos.

5) Accesibilidad (A11y)
- Roles ARIA y navegación por teclado en tarjetas KPI y tabla (focus/skip links).
- Tamaños táctiles y hit area consistente; etiquetas descriptivas y ayuda inline.

---

## Funcionalidad

1) CSV y robustez de datos
- Mapeo flexible de encabezados (alias por origen: MetaTrader 4/5, QuantAnalyzer, etc.).
- Soporte de múltiples formatos de fecha/hora y zona horaria configurable por usuario.
- Derivación de `netProfit` si falta (profit - commission - swap) y validación de integridad.
- Normalización de separadores decimales y miles.

2) Filtros avanzados
- Filtros por tipo (Buy/Sell), rango de pips, duración, Win/Loss, rango de `netProfit`.
- Guardar conjuntos de filtros como presets y compartirlos (export/import JSON de filtros).
- Selector rápido de estrategias por severidad (critical/warning/ok) y por volumen de trades.

3) Selección y gating
- Panel de recomendaciones de gating automáticas basado en umbrales y reciente desempeño.
- Vista de detalles de gating con razones y trade list filtrada (ya hay `StrategyGatingDetails`; extender con MAE/MFE).

4) Multi-archivo y comparación
- Cargar múltiples CSVs y comparar lado a lado (equity, KPIs, correlaciones). 
- Merge por fecha/símbolo/estrategia para construir portafolios combinados.

5) Exportación y persistencia
- Exportar gráficos a PNG/SVG y reportes a PDF/CSV con estado de filtros.
- Persistir layout/prefs por ruta (tarjetas KPI: colapsadas/compactas, orden).

---

## Análisis

1) KPIs adicionales
- Sharpe, Sortino, Calmar/MAR, Omega Ratio.
- Recovery y Consistency Score (volatilidad del `netProfit` por estrategia).
- Expectancy y PF por ventana móvil configurable; desviación estándar de PnL por trade.

2) Riesgo y drawdown
- Duración de drawdowns y tiempo de recuperación.
- VaR/CVaR diario y semanal por estrategia y global.
- MAE/MFE por trade y por estrategia para analizar stop/target.

3) Estacionalidad y regímenes
- Segmentación por sesión refinada y por volatilidad (ATR proxy) y tendencia (RSI/ADX simple, heurístico).
- Heatmaps mensuales/semanales; distribución por hora y día con cuantiles.

4) Estadística y significancia
- Bootstrapping/Monte Carlo de secuencias de trades; intervalos de confianza de KPIs.
- Tests de estabilidad (p-value simple de diferencia de medias entre períodos).

5) Rolling y estabilidad
- Selector de ventana (N trades, N días) para Rolling Win Rate/Expectancy.
- Métrica de drift entre períodos (K-S test simplificado para PnL).

---

## Features

1) Simulación y operativa
- Extender `LiveOpsSimulator` con escenarios combinados (daily+weekly+streak) y reglas por estrategia.
- Reporte comparativo de escenarios con gráficos y export (CSV/PNG).

2) Compartir y colaboración
- Export de presets de filtros/umbrales; import con validación.
- Generar enlace compartible con estado (querystring codificado) para reproducir vistas.

3) Integraciones
- Ingesta desde APIs (Google Drive/Dropbox), y webhooks de export directo.
- Conexión con MetaTrader via archivo compartido y polling; auto-refresco.

4) Rendimiento y arquitectura
- Memoización de selectores más pesados y cache por datasets.
- Virtualización total en tablas grandes (ya existe `react-virtuoso`, revisar columnas pegajosas/pinning).
- Reducción de trabajo de re-render en `StrategyKpiCards` y gráficos (keys y dependencias). 
- Dividir cálculos (series, stats) en Web Workers para datasets muy grandes.

5) Experiencia de desarrollo
- JSDoc/Tipos para `Trade` y módulo de KPIs; pruebas unitarias en utils.
- Storybook de componentes (KPI Cards, Charts) para validar estados.

---

## Prioridades sugeridas (90 días)

- Semana 1–2 (Quick wins)
  - Drag & drop de CSV + estados vacíos.
  - Presets de filtros guardables y Sticky FilterBar.
  - Export de CSV desde tabla con filtros aplicados.

- Semana 3–6 (Funcionalidad/Análisis)
  - Filtros avanzados (tipo/duración/pips/RR) y severidad.
  - KPIs avanzados (Sharpe/Sortino/Calmar) y Rolling configurable.
  - MAE/MFE y duración de drawdowns.

- Semana 7–9 (Comparación/Reportes)
  - Multi-archivo y comparación lado a lado.
  - Export de gráficos a PNG/SVG y reporte PDF.

- Semana 10–12 (Integraciones/DX)
  - Import/export de presets/umbrales.
  - Web Workers para cálculos; pruebas básicas en utils.

---

## Quick wins

- Mejorar mensajes de error de CSV con listado de columnas faltantes y ejemplos.
- Contadores y chips en FilterBar (símbolos/estrategias activos).
- Tooltips con definiciones (PF, WR, Expectancy) en `Overview`.
- Botón "Copiar enlace" que persista filtros en la URL.

## Notas técnicas concretas

- `src/services/csv.js`: aceptar múltiples patrones de fecha (`yyyy/MM/dd HH:mm:ss`, `dd-MM-yyyy HH:mm`) y zona horaria.
- `src/components/FilterBar.jsx`: permitir multi-select de símbolos; presets guardables; estados visuales (valid/invalid).
- `src/components/StrategyKpiCards.jsx`: mostrar "razón de severidad" (DD/WR/PF) y pin de estrategias.
- `src/components/charts/*`: agregar zoom/pan y selector de ventana; export a imagen.
- `src/components/TradesTable.jsx`: pin de columnas, footer agregados y export con filtros.
- `src/shared/utils/series.js`: añadir funciones para MAE/MFE y duración de drawdowns.

---

Este plan prioriza mejoras de experiencia y robustez analítica, manteniendo la arquitectura actual. Podemos iterar entregables por semana y validar con datasets reales para calibrar umbrales y visualizaciones.