# Metatrader Analyzer

**English** | [Español](README.es.md)

[![Live demo](https://img.shields.io/badge/Live%20demo-metatrader--analysis.vercel.app-000?style=flat-square&logo=vercel&logoColor=white)](https://metatrader-analysis.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A local-first web application for quantitative analysis of trading results. It ingests CSV/HTML trade reports exported from **MetaTrader 4/5** and **StrategyQuant X** and turns them into interactive dashboards: key metrics, equity curves, drawdown, risk simulations, temporal heatmaps, MAE/MFE analysis and expectancy.

Everything runs in the browser — there is no backend and trading data never leaves your machine.

**Live demo**: https://metatrader-analysis.vercel.app

---

## Features

- **CSV / HTML ingestion** with PapaParse (native MT4/MT5 exports and StrategyQuant formats).
- **Interactive dashboards** with key metrics: net profit, profit factor, win rate, max drawdown, recovery factor and more.
- **Equity and drawdown analysis**: detailed curves, return histograms and accumulated performance.
- **Risk management**: Monte Carlo simulation, risk of ruin, stability metrics and configurable initial capital / risk per trade.
- **Temporal analysis**: yearly/monthly heatmaps, performance by hour/day, trade duration distribution and a trade calendar.
- **Portfolio optimization**: correlation analysis and strategy allocation helpers.
- **MAE/MFE analysis**: scatter plots and efficiency distributions for entries and exits.
- **Expectancy analysis**: expectancy mapping and trade-quality breakdowns.
- **Filtering**: date range, symbol, trade side (buy/sell) and magic number, with reactive recalculation.
- **Performance**: Web Workers keep heavy calculations off the main thread; virtualized tables handle large trade histories.

## Tech stack

- **Core**: React 19 + Vite + React Router v7
- **State**: Zustand v5 (with persistence)
- **UI**: Chakra UI v3 + Framer Motion + react-icons
- **Charts**: Apache ECharts v6 (via `echarts-for-react`)
- **Data**: PapaParse (CSV), date-fns, react-virtuoso
- **Workers**: Web Workers for Monte Carlo, risk of ruin, KMeans and other heavy calculations

## Repository layout

```text
MetatraderAnalysis/
├── metatrader-analyzer/   # React application (Vite)
│   ├── src/
│   │   ├── components/    # Reusable UI + charts (calendar/, ui/, layout/)
│   │   ├── pages/         # Dashboard, Overview, Charts, Risk, Trades, MAE/MFE, Expectancy
│   │   ├── store/         # Zustand state (data, filters, preferences)
│   │   └── workers/       # Web Workers for heavy calculations
│   ├── public/
│   └── package.json
├── docs/                  # Project documentation
├── CLAUDE.md              # Architecture notes for AI agents
├── LICENSE
└── README.md
```

## Getting started

Requirements: Node.js 18+ and a recent browser (Chrome, Firefox, Edge or Safari).

```bash
git clone https://github.com/sebasaurio/MetatraderAnalysis.git
cd MetatraderAnalysis/metatrader-analyzer
npm install
npm run dev
```

The app is available at `http://localhost:5173` (or the next free port Vite reports).

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

## Usage

1. Open the app and drag & drop a `.csv` or `.htm` report, or use the upload area.
2. The app parses closed trades and generates all views automatically.
3. Navigate between sections:
   - **Dashboard** — executive summary with headline KPIs.
   - **Overview** — detailed accumulated performance.
   - **Charts** — specialized charts (equity curve, drawdown, return histograms).
   - **Risk** — risk simulations and probability of ruin.
   - **Trades** — full trade table with advanced filters.
   - **MAE/MFE** — entry/exit quality scatter plots.
   - **Expectancy** — mathematical expectancy analysis.
4. Refine results with the filters (dates, symbol, side, magic number) and risk parameters (initial capital, risk per trade).

### Data flow

1. CSV/HTML ingestion with PapaParse.
2. Storage in the Zustand store (client-side only).
3. Reactive filtering.
4. Heavy calculations delegated to Web Workers.
5. Visualization with Apache ECharts.

## License

[MIT](LICENSE) © 2026 Sebastian Cardoza
