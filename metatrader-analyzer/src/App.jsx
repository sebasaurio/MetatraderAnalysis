import { useMemo, useEffect, useState } from 'react'
import { useStore } from './store/useStore'
import { parseCsvFile, parseCsvText } from './services/csv'
import Filters from './components/Filters'
import TradesTable from './components/TradesTable'
import StrategyReport from './components/StrategyReport'
import {
  EquityChart,
  UnderwaterChart,
  MonthlyPerformance,
  ReturnsHistogram,
  DurationReturnScatter,
  WeekHourPerformance,
  StrategyDispersion,
  StrategyCorrelation,
  RollingMetrics,
} from './components/charts'
import Sidebar from './components/layout/Sidebar'
import Card from './components/ui/Card'
import Tabs from './components/ui/Tabs'
import MonthlyTradesCalendar from './components/MonthlyTradesCalendar'
import MetricsSummary from './components/MetricsSummary'
import StrategyKpiCards from './components/StrategyKpiCards'
import TooltipIcon from './components/ui/TooltipIcon'
import Overview from './components/Overview'
import './index.css'
import './App.css'

// UI refactor: se elimina lógica local de parseo (ahora en services/csv)

function App() {
  const {
    trades,
    headers,
    rawByTicket,
    filters,
    selectedStrategies,
    error,
    setTrades,
    setHeaders,
    setRawByTicket,
    setFilters,
    setSelectedStrategies,
    setError,
  } = useStore()

  const [activeId, setActiveId] = useState('top')
  const [fileName, setFileName] = useState('')

  const symbols = useMemo(() => {
    const s = new Set(trades.map(t => t.symbol).filter(Boolean))
    return Array.from(s).sort()
  }, [trades])

  const strategies = useMemo(() => {
    const s = new Set(trades.map(t => t.strategy).filter(Boolean))
    return Array.from(s).sort()
  }, [trades])

  useEffect(() => {
    const root = document.querySelector('.content')
    const ids = [
      'top',
      'overview',
      'chart-equity',
      'chart-underwater',
      'chart-monthly',
      'chart-histogram',
      'chart-duration-return',
      'chart-weekhour',
      'chart-dispersion',
      'chart-correlation',
      'chart-rolling',
      'chart-trades',
    ]
    const elements = ids.map(id => document.getElementById(id)).filter(Boolean)
    if (!root || elements.length === 0) return
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible?.target?.id) setActiveId(visible.target.id)
      },
      { root, rootMargin: '0px 0px -40% 0px', threshold: [0.1, 0.25, 0.5] }
    )
    elements.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  function scrollToId(id) {
    const container = document.querySelector('.content')
    const el = document.getElementById(id)
    if (!container || !el) return
    const cRect = container.getBoundingClientRect()
    const eRect = el.getBoundingClientRect()
    const top = eRect.top - cRect.top + container.scrollTop
    setActiveId(id)
    container.scrollTo({ top, behavior: 'smooth' })
    if (history?.replaceState) history.replaceState(null, '', `#${id}`)
  }

  function backToTop() {
    const el = document.querySelector('.content')
    if (el) el.scrollTo({ top: 0, behavior: 'smooth' })
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // No seleccionar estrategias automáticamente al cargar CSV

  // Filtrado base por fecha, símbolo y comentario (sin aplicar selección de estrategias)
  const filteredByInputs = useMemo(() => {
    // Filtro solo por fecha (sin hora): normaliza a inicio/fin de día
    const startRaw = filters.start ? new Date(filters.start) : null
    const endRaw = filters.end ? new Date(filters.end) : null
    const start = startRaw ? new Date(startRaw.getFullYear(), startRaw.getMonth(), startRaw.getDate(), 0, 0, 0, 0) : null
    const end = endRaw ? new Date(endRaw.getFullYear(), endRaw.getMonth(), endRaw.getDate(), 23, 59, 59, 999) : null

    return trades.filter(t => {
      const time = t.openTime || t.closeTime
      const inStart = start ? (time && time >= start) : true
      const inEnd = end ? (time && time <= end) : true
      const symbolOk = filters.symbol ? t.symbol === filters.symbol : true
      const commentOk = filters.comment ? String(t.comment).includes(filters.comment) || String(t.strategy).includes(filters.comment) : true
      return inStart && inEnd && symbolOk && commentOk
    })
  }, [trades, filters])

  // Aplica selección de estrategias mediante checkboxes
  const filteredTrades = useMemo(() => {
    if (!selectedStrategies.length) return filteredByInputs
    const set = new Set(selectedStrategies)
    return filteredByInputs.filter(t => set.has(t.strategy))
  }, [filteredByInputs, selectedStrategies])

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setError('')
    try {
      const { normalized, fields, rawByTicket, missing } = await parseCsvFile(file)
      if (missing.length) {
        setError(`Faltan columnas requeridas: ${missing.join(', ')}`)
        return
      }
      setHeaders(fields)
      setRawByTicket(rawByTicket)
      setTrades(normalized)
    } catch (err) {
      setError(String(err))
    }
  }

  async function loadSample() {
    setError('')
    try {
      let res = await fetch('/QuantAnalyzer1.csv')
      if (!res.ok) {
        // fallback relativo
        res = await fetch('QuantAnalyzer1.csv')
      }
      if (!res.ok) throw new Error('No se encontró QuantAnalyzer1.csv en /public')
      const text = await res.text()
      const { normalized, fields, rawByTicket, missing } = await parseCsvText(text)
      if (missing.length) {
        setError(`Faltan columnas requeridas: ${missing.join(', ')}`)
        return
      }
      setHeaders(fields)
      setRawByTicket(rawByTicket)
      setTrades(normalized)
      setFileName('QuantAnalyzer1.csv')
    } catch (e) {
      setError(String(e.message || e))
    }
  }

  return (
    <div className="container">
      <div className="layout">
        <Sidebar activeId={activeId} onNavigate={scrollToId} tradesCount={filteredTrades.length} />
        <div className="content">
          <header className="header" id="top">
            <h1>Dashboard</h1>
            <div className="actions">
              <div className="file-upload">
                <input id="upload-csv" type="file" accept=".csv" onChange={handleFile} />
                <label htmlFor="upload-csv" className="file-label btn-secondary">Subir CSV</label>
                {fileName && <span className="file-name">{fileName}</span>}
              </div>
              <button className="btn-primary" onClick={loadSample}>Cargar CSV</button>
            </div>
            {error && <div className="error">{error}</div>}
          </header>

          {/* Nueva página de resumen */}
          <Overview trades={filteredTrades} />

          <Tabs
            initial="graficos"
            tabs={[
              {
                id: 'graficos',
                label: 'Gráficos',
                node: (
                  <>
                    {/* Resumen visual con KPIs por estrategia */}
                    <StrategyKpiCards
                      trades={filteredTrades}
                      selectedStrategies={selectedStrategies}
                      onSelectStrategies={setSelectedStrategies}
                    />
                    {/* Resumen global */}
                    <MetricsSummary trades={filteredTrades} />

                    <div className="charts-rows">
                      <Card title="Filtros">
                        <Filters symbols={symbols} filters={filters} onChange={setFilters} />
                      </Card>

                      <Card title="Reporte por Estrategia">
                        <StrategyReport
                          trades={filteredByInputs}
                          selected={selectedStrategies}
                          onSelectStrategies={setSelectedStrategies}
                        />
                      </Card>
                    </div>

                    <div className="charts-rows">
                      <Card title="Performance Chart" id="chart-equity" right={<TooltipIcon text="Curva de equity acumulada por estrategia; identifica consistencia y drawdowns." />}>
                        <EquityChart trades={filteredTrades} selectedStrategies={selectedStrategies} />
                      </Card>

                      <Card title="Underwater (Drawdown)" id="chart-underwater" right={<TooltipIcon text="Drawdown porcentual por estrategia; mide profundidad y duración de caídas." />}>
                        <UnderwaterChart trades={filteredTrades} selectedStrategies={selectedStrategies} />
                      </Card>

                      <Card title="Monthly Performance" id="chart-monthly" right={<TooltipIcon text="Rendimiento agregado por mes por estrategia; detecta estacionalidad." />}>
                        <MonthlyPerformance trades={filteredTrades} selectedStrategies={selectedStrategies} />
                      </Card>

                      <Card title="Returns Histogram" id="chart-histogram" right={<TooltipIcon text="Distribución de retornos por trade; identifica sesgo y colas." />}>
                        <ReturnsHistogram trades={filteredTrades} selectedStrategies={selectedStrategies} />
                      </Card>

                      <Card title="Duration vs Return" id="chart-duration-return" right={<TooltipIcon text="Relación entre duración del trade y retorno; evalúa eficiencia temporal." />}>
                        <DurationReturnScatter trades={filteredTrades} selectedStrategies={selectedStrategies} />
                      </Card>

                      <Card title="Performance por día y hora" id="chart-weekhour" right={<TooltipIcon text="Rendimiento por día de semana y hora; encuentra ventanas horarias óptimas." />}>
                        <WeekHourPerformance trades={filteredTrades} selectedStrategies={selectedStrategies} />
                      </Card>

                      <Card title="Returns Dispersion" id="chart-dispersion" right={<TooltipIcon text="Rango (min–max) y mediana de retornos por estrategia; evalúa dispersión." />}>
                        <StrategyDispersion trades={filteredTrades} selectedStrategies={selectedStrategies} />
                      </Card>

                      <Card title="Correlation Matrix" id="chart-correlation" right={<TooltipIcon text="Correlación de rendimientos diarios entre estrategias; evalúa diversificación." />}>
                        <StrategyCorrelation trades={filteredTrades} selectedStrategies={selectedStrategies} />
                      </Card>

                      <Card title="Rolling Metrics (Win rate & Expectancy)" id="chart-rolling" right={<TooltipIcon text="Evolución del win rate y expectancy usando ventana móvil; monitorea estabilidad." />}>
                        <RollingMetrics trades={filteredTrades} selectedStrategies={selectedStrategies} />
                      </Card>
                    </div>
                  </>
                )
              },
              {
                id: 'trades',
                label: 'Trades',
                node: (
                  <>
                    <div className="charts-rows">
                      <Card title="Calendario mensual" id="calendar-trades">
                        <MonthlyTradesCalendar trades={filteredTrades} />
                      </Card>

                      <Card title="Trades" id="chart-trades">
                        <div className="table-wrap">
                          <TradesTable trades={filteredTrades} headers={headers} rawByTicket={rawByTicket} />
                        </div>
                      </Card>
                    </div>
                  </>
                )
              }
            ]}
          />
          {activeId !== 'top' && (
            <button className="back-to-top" onClick={backToTop}>Volver arriba</button>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
