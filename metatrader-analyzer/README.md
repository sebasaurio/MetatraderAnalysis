# Metatrader Analyzer

Dashboard interactivo para analizar resultados de trading (MetaTrader) a partir de archivos CSV. Permite cargar un reporte, validar columnas, agrupar por estrategia (extraída del comentario de la orden), aplicar filtros y visualizar KPIs y métricas clave con gráficos.

## Descripción e intención

- Unificar el análisis de backtests y/o resultados reales exportados desde MetaTrader o herramientas afines (como QuantAnalyzer) en un único panel.
- Identificar estrategias robustas y descartar las débiles mediante KPIs (Win Rate, Profit Factor, Expectancy, Drawdown, etc.).
- Visualizar la evolución de la curva de equity, drawdowns, estacionalidad mensual, distribución de retornos, correlaciones entre estrategias y métricas rodantes.
- Facilitar la comparación y selección de estrategias y símbolos bajo distintos filtros y ventanas temporales.

## Características clave

- Carga de CSV con validación de columnas requeridas.
- Detección de estrategia a partir de `Order comment` (patrón tipo `Strategy_...`).
- Filtros por rango de fechas, símbolo y comentario.
- Resumen global de KPIs y tarjetas por estrategia con indicadores de severidad.
- Selección de estrategias para enfocar los gráficos y métricas.
- Tabla de trades mostrando las columnas originales del CSV (hasta 1000 filas por rendimiento).
- Persistencia de ciertos ajustes UI vía `localStorage` (por ejemplo, ordenamiento/agrupación en las tarjetas KPI).

## Formato de datos (CSV)

Este proyecto espera un CSV con las siguientes columnas mínimas:

- `Type`
- `Ticket`
- `Symbol`
- `Lots`
- `Buy/sell`
- `Open Price`
- `Close price`
- `Open time`
- `Close time`
- `Open date`
- `Close date`
- `Profit`
- `Swap`
- `Commission`
- `Net profit`
- `T/P`
- `S/L`
- `Pips`
- `Result`
- `Trade duration (hours)`
- `Magic number`
- `Order comment`
- `Account`

Notas:
- Fechas/horas se parsean con `date-fns` y el formato habitual del export (p.ej. `yyyy/MM/dd HH:mm:ss`).
- La estrategia se infiere desde `Order comment` usando un patrón tipo `Strategy_1_2_3` (si no coincide, se usa `Unknown`).

## Visualizaciones incluidas

- Equity acumulada por estrategia.
- Underwater (Drawdown %) por estrategia.
- Rendimiento mensual agregado.
- Histograma de retornos por trade.
- Dispersión duración vs retorno.
- Rendimiento por día de semana y hora.
- Dispersión de retornos por estrategia (rango min–max y mediana).
- Matriz de correlación de rendimientos diarios entre estrategias.
- Métricas rodantes (Win Rate y Expectancy) en ventana móvil.

## KPIs y cálculos

- `Win Rate`, `Profit Factor`, `Expectancy`, `Payoff Ratio`.
- Sumatorios y promedios por estrategia de `Net profit`, `Pips`, `Commission`, `Swap`.
- Duraciones: mínimo, máximo, promedio y mediana.
- Umbrales de alertas configurables (ver `src/shared/config/alerts.js`):
  - `profitFactor`: warning/critical
  - `winRatePct`: warning/critical
  - `drawdownMultipleOfMedianProfitAbs`: warning/critical
  - Se puede sobreescribir vía `localStorage` o `window.CONFIG.alertThresholds`.

## Requisitos

- Node.js 18+ (recomendado)
- npm 9+

## Instalación y ejecución

1. Instalar dependencias:
   - `npm install`
2. Ejecutar en desarrollo:
   - `npm run dev`
   - Abrir `http://localhost:5173/`
3. Build de producción:
   - `npm run build`
4. Previsualización del build:
   - `npm run preview`

## Uso

- Desde el header del dashboard:
  - Subir un archivo `.csv` con el formato esperado.
  - O cargar el CSV de ejemplo con el botón `Cargar CSV` (usa `public/QuantAnalyzer1.csv`).
- Aplicar filtros (fecha, símbolo, comentario) para acotar el set de trades.
- Seleccionar estrategias desde las tarjetas KPI o el reporte para enfocar gráficos y métricas.
- Explorar las secciones del sidebar para navegar entre visualizaciones.

## Arquitectura y estructura

- `React` + `Vite` (dev server y build rápido).
- Estado global con `Zustand` (`src/store/useStore.js`).
- Parseo de CSV con `PapaParse` (`src/services/csv.js`) y normalización de tipos/fechas.
- Gráficos con `Recharts` (`src/components/charts/*`).
- Utilidades y configuración en `src/shared/*`.
- Componentes UI reutilizables en `src/components/ui/*`.

Estructura de carpetas principal:

- `src/App.jsx`: Orquestador del dashboard, carga de CSV y layout.
- `src/services/csv.js`: Validación de encabezados, parseo y normalización.
- `src/store/useStore.js`: Estado global (trades, headers, filtros, selección, errores).
- `src/features/strategy/*`: Selectores y cálculos de KPIs por estrategia.
- `src/components/charts/*`: Gráficos (equity, drawdown, mensual, histogramas, correlación, etc.).
- `src/components/StrategyKpiCards.jsx`: Tarjetas KPI con agrupación por severidad y opciones de UI.
- `src/components/StrategyReport.jsx`: Tabla/resumen por estrategia y selección masiva.
- `src/components/TradesTable.jsx`: Render de columnas originales del CSV (muestra hasta 1000 filas).
- `public/QuantAnalyzer1.csv`: Ejemplo de dataset.

## Dependencias

- `react`, `react-dom`
- `zustand`
- `papaparse`
- `recharts`
- `date-fns`
- `react-icons`
- `vite`

## Limitaciones y supuestos

- El CSV debe incluir todas las columnas requeridas (si faltan, se mostrará un error).
- La métrica `Net profit` se asume como la base para equity/drawdown y agregados.
- La tabla limita el render a 1000 filas por rendimiento (se puede ampliar con virtualización si se requiere).
- Los formatos de fecha/hora deben coincidir con el export del origen.

## Roadmap sugerido

- Arrastrar y soltar (drag & drop) para importar CSV.
- Exportar reportes (PDF/CSV) de KPIs y gráficos.
- UI para ajustar umbrales de alertas y preferencias avanzadas.
- Virtualización completa en tabla de trades para datasets muy grandes.
- Soporte para múltiples archivos y comparación lado a lado.

## Contribuir

- Issues, mejoras y PRs son bienvenidos. Mantener el estilo y estructura del proyecto.

## Licencia

- No especificada. Ajustar según necesidades del equipo/proyecto.
