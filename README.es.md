# Metatrader Analyzer

[English](README.md) | **Español**

[![Demo en vivo](https://img.shields.io/badge/Demo-metatrader--analysis.vercel.app-000?style=flat-square&logo=vercel&logoColor=white)](https://metatrader-analysis.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Aplicación web local-first para el análisis cuantitativo de resultados de trading. Procesa reportes CSV/HTML exportados desde **MetaTrader 4/5** y **StrategyQuant X** y los convierte en dashboards interactivos: métricas clave, curvas de equity, drawdown, simulaciones de riesgo, mapas de calor temporales, análisis MAE/MFE y expectativa matemática.

Todo corre en el navegador — no hay backend y los datos de trading nunca salen de tu máquina.

**Demo en vivo**: https://metatrader-analysis.vercel.app

---

## Características

- **Carga de CSV / HTML** con PapaParse (exportes nativos de MT4/MT5 y formatos de StrategyQuant).
- **Dashboards interactivos** con métricas clave: beneficio neto, profit factor, win rate, drawdown máximo, factor de recuperación y más.
- **Análisis de equity y drawdown**: curvas detalladas, histogramas de retorno y rendimiento acumulado.
- **Gestión de riesgo**: simulación de Monte Carlo, risk of ruin, métricas de estabilidad y capital inicial / riesgo por operación configurables.
- **Análisis temporal**: heatmaps anuales/mensuales, rendimiento por hora/día, distribución de duración de operaciones y calendario de trades.
- **Optimización de portafolio**: análisis de correlaciones y herramientas de asignación de estrategias.
- **Análisis MAE/MFE**: gráficos de dispersión y distribuciones de eficiencia de entradas y salidas.
- **Análisis de expectativa**: mapeo de expectativa y desglose de calidad de trades.
- **Filtros**: rango de fechas, símbolo, lado de la operación (compra/venta) y magic number, con recálculo reactivo.
- **Rendimiento**: Web Workers sacan los cálculos pesados del hilo principal; las tablas virtualizadas manejan historiales grandes.

## Tecnologías

- **Core**: React 19 + Vite + React Router v7
- **Estado**: Zustand v5 (con persistencia)
- **UI**: Chakra UI v3 + Framer Motion + react-icons
- **Gráficos**: Apache ECharts v6 (vía `echarts-for-react`)
- **Datos**: PapaParse (CSV), date-fns, react-virtuoso
- **Workers**: Web Workers para Monte Carlo, risk of ruin, KMeans y otros cálculos pesados

## Estructura del repositorio

```text
MetatraderAnalysis/
├── metatrader-analyzer/   # Aplicación React (Vite)
│   ├── src/
│   │   ├── components/    # UI reutilizable + gráficos (calendar/, ui/, layout/)
│   │   ├── pages/         # Dashboard, Overview, Charts, Risk, Trades, MAE/MFE, Expectancy
│   │   ├── store/         # Estado Zustand (datos, filtros, preferencias)
│   │   └── workers/       # Web Workers para cálculos pesados
│   ├── public/
│   └── package.json
├── docs/                  # Documentación del proyecto
├── CLAUDE.md              # Notas de arquitectura para agentes de IA
├── LICENSE
└── README.md
```

## Inicio rápido

Requisitos: Node.js 18+ y un navegador reciente (Chrome, Firefox, Edge o Safari).

```bash
git clone https://github.com/sebasaurio/MetatraderAnalysis.git
cd MetatraderAnalysis/metatrader-analyzer
npm install
npm run dev
```

La aplicación está disponible en `http://localhost:5173` (o el siguiente puerto libre que indique Vite).

### Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo Vite |
| `npm run build` | Build de producción |
| `npm run preview` | Previsualiza el build de producción |
| `npm run lint` | Ejecuta ESLint |

## Uso

1. Abre la aplicación y arrastra un reporte `.csv` o `.htm` al área de carga.
2. La app parsea las operaciones cerradas y genera todas las vistas automáticamente.
3. Navega entre las secciones:
   - **Dashboard** — resumen ejecutivo con los KPIs principales.
   - **Overview** — rendimiento acumulado detallado.
   - **Charts** — gráficos especializados (curva de equity, drawdown, histogramas de retorno).
   - **Risk** — simulaciones de riesgo y probabilidad de ruina.
   - **Trades** — tabla completa de operaciones con filtros avanzados.
   - **MAE/MFE** — gráficos de dispersión de calidad de entrada/salida.
   - **Expectancy** — análisis de expectativa matemática.
4. Refina los resultados con los filtros (fechas, símbolo, lado, magic number) y los parámetros de riesgo (capital inicial, riesgo por operación).

### Flujo de datos

1. Ingesta de CSV/HTML con PapaParse.
2. Almacenamiento en el store de Zustand (solo en el cliente).
3. Filtrado reactivo.
4. Cálculos pesados delegados a Web Workers.
5. Visualización con Apache ECharts.

## Licencia

[MIT](LICENSE) © 2026 Sebastian Cardoza
