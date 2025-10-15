import React, { useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import { parseCsvFile, parseCsvText } from '../services/csv'
import Overview from '../components/Overview'
import Card from '../components/ui/Card'
import { formatCurrency } from '../shared/config/format'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, BarChart, Bar, Tooltip } from 'recharts'
import { useEffect } from 'react'
import { selectFilteredTrades } from '../features/trades/selectors'
import { buildEquitySeries, buildDailyPnl, computeMaxDrawdown } from '../shared/utils/series'
import FilterBar from '../components/FilterBar'

export default function Dashboard() {
  const {
    trades,
    setTrades,
    setHeaders,
    setRawByTicket,
    error,
    setError,
  } = useStore()
  const [fileName, setFileName] = useState('')
  const { filters, setFilters, selectedStrategies } = useStore()

  // Símbolos y estrategias ahora los maneja FilterBar internamente

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  const equitySeries = useMemo(() => buildEquitySeries(filteredTrades), [filteredTrades])
  const balance = equitySeries.length ? equitySeries[equitySeries.length - 1].equity : 0
  const maxDD = useMemo(() => computeMaxDrawdown(equitySeries), [equitySeries])
  const daily = useMemo(() => buildDailyPnl(filteredTrades), [filteredTrades])
  const bestDay = daily.length ? Math.max(...daily.map(d => d.pnl)) : 0
  const worstDay = daily.length ? Math.min(...daily.map(d => d.pnl)) : 0

  // Presets y limpieza ahora los maneja FilterBar

  // Persistencia de filtros gestionada por Zustand (useStore con persist)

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
    <>
      <header className="header">
        <h1>Dashboard</h1>
        <div className="actions">
          <div className="file-upload">
            <input id="upload-csv" type="file" accept=".csv" onChange={handleFile} />
            <label htmlFor="upload-csv" className="file-label btn-secondary">Subir CSV</label>
            {fileName && <span className="file-name">{fileName}</span>}
          </div>
        </div>
        <FilterBar />
        {error && <div className="error">{error}</div>}
      </header>
      {filteredTrades && filteredTrades.length > 0 && (
        <section className="kpi-section">
          <div className="cards">
            <Card title="Balance">
              <div className="metric">
                <div className="metric-label">Acumulado</div>
                <div className={`metric-value ${balance >= 0 ? 'pos' : 'neg'}`}>{formatCurrency(balance)}</div>
              </div>
              <div style={{ width: '100%', height: 60 }}>
                <ResponsiveContainer>
                  <LineChart data={equitySeries} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <XAxis dataKey="time" hide />
                    <YAxis hide />
                    <Line type="monotone" dataKey="equity" stroke="#7c83ff" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="Max Drawdown">
              <div className="metric">
                <div className="metric-label">Peak→Trough</div>
                <div className="metric-value neg">{formatCurrency(-Math.abs(maxDD))}</div>
              </div>
              <div style={{ width: '100%', height: 60 }}>
                <ResponsiveContainer>
                  <LineChart data={equitySeries.map(p=>({ ...p, equity:-p.equity }))} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <XAxis dataKey="time" hide />
                    <YAxis hide />
                    <Line type="monotone" dataKey="equity" stroke="#ef4444" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="Best Day PNL">
              <div className="metric">
                <div className="metric-label">Máximo diario</div>
                <div className="metric-value pos">{formatCurrency(bestDay)}</div>
              </div>
            </Card>
            <Card title="Worst Day PNL">
              <div className="metric">
                <div className="metric-label">Mínimo diario</div>
                <div className="metric-value neg">{formatCurrency(worstDay)}</div>
              </div>
            </Card>
            <Card title="Daily PNL (mini)">
              <div className="metric">
                <div className="metric-label">Por día</div>
              </div>
              <div style={{ width: '100%', height: 60 }}>
                <ResponsiveContainer>
                  <BarChart data={daily} margin={{ top: 2, right: 6, left: 6, bottom: 2 }}>
                    <XAxis dataKey="day" hide />
                    <YAxis hide />
                    <Tooltip formatter={(value)=>[formatCurrency(value),'PNL']} cursor={{ fill: 'rgba(255,255,255,0.06)' }} />
                    <Bar dataKey="pnl" barSize={6} fill="#7c83ff" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </section>
      )}
      {filteredTrades && filteredTrades.length > 0 ? (
        <Overview trades={filteredTrades} />
      ) : (
        <section className="panel panel--flat">
          <p>Sube o carga un CSV para ver el dashboard con métricas, tarjetas y gráficos.</p>
        </section>
      )}
    </>
  )
}