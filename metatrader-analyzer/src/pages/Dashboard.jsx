import React, { useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import { parseCsvFile, parseCsvText } from '../services/csv'
import Overview from '../components/Overview'
import Card from '../components/ui/Card'
import { formatCurrency } from '../shared/config/format'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, BarChart, Bar, Tooltip } from 'recharts'
import { useEffect } from 'react'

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
  const { filters, setFilters } = useStore()

  const symbols = useMemo(() => {
    const s = new Set()
    for (const t of trades) s.add(t.symbol)
    return Array.from(s).sort()
  }, [trades])

  const strategies = useMemo(() => {
    const s = new Set()
    for (const t of trades) if (t.strategy) s.add(t.strategy)
    return Array.from(s).sort()
  }, [trades])

  function inRange(date, startStr, endStr) {
    if (!date) return true
    const d = new Date(date)
    if (startStr) {
      const s = new Date(startStr)
      if (d < s) return false
    }
    if (endStr) {
      const e = new Date(endStr)
      e.setHours(23,59,59,999)
      if (d > e) return false
    }
    return true
  }

  const filteredTrades = useMemo(() => {
    const comment = (filters.comment || '').toLowerCase()
    return trades.filter(t => (
      (!filters.symbol || t.symbol === filters.symbol) &&
      (!filters.strategy || t.strategy === filters.strategy) &&
      (!comment || (t.comment || '').toLowerCase().includes(comment)) &&
      inRange(t.closeTime || t.openTime, filters.start, filters.end)
    ))
  }, [trades, filters])

  function buildEquitySeries(list) {
    const ordered = list.slice().sort((a, b) => new Date(a.closeTime || a.openTime || 0) - new Date(b.closeTime || b.openTime || 0))
    let cum = 0
    return ordered.map(t => {
      cum += Number(t.netProfit || 0)
      const time = (t.closeTime || t.openTime)?.toLocaleString?.() || ''
      return { time, equity: cum }
    })
  }

  function computeMaxDrawdown(series) {
    let peak = -Infinity
    let maxDD = 0
    for (const p of series) {
      peak = Math.max(peak, p.equity)
      const dd = peak - p.equity
      if (dd > maxDD) maxDD = dd
    }
    return maxDD
  }

  function buildDailyPnl(list) {
    const byDay = new Map()
    for (const t of list) {
      const d = (t.closeTime || t.openTime)
      const day = d ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` : 'Unknown'
      byDay.set(day, (byDay.get(day) || 0) + Number(t.netProfit || 0))
    }
    return Array.from(byDay.entries()).sort((a,b)=>a[0]>b[0]?1:-1).map(([day, pnl]) => ({ day, pnl }))
  }

  const equitySeries = useMemo(() => buildEquitySeries(filteredTrades), [filteredTrades])
  const balance = equitySeries.length ? equitySeries[equitySeries.length - 1].equity : 0
  const maxDD = useMemo(() => computeMaxDrawdown(equitySeries), [equitySeries])
  const daily = useMemo(() => buildDailyPnl(filteredTrades), [filteredTrades])
  const bestDay = daily.length ? Math.max(...daily.map(d => d.pnl)) : 0
  const worstDay = daily.length ? Math.min(...daily.map(d => d.pnl)) : 0

  function setPreset(days) {
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - (days - 1))
    const toStr = (d) => d.toISOString().slice(0,10)
    setFilters({ ...filters, start: toStr(start), end: toStr(end) })
  }

  // Persist filters in localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem('dashboardFiltersV1')
      if (raw) {
        const saved = JSON.parse(raw)
        if (saved && typeof saved === 'object') {
          setFilters({ ...filters, ...saved })
        }
      }
    } catch (e) {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('dashboardFiltersV1', JSON.stringify(filters))
    } catch (e) {
      // ignore
    }
  }, [filters])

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
          <button className="btn-primary" onClick={loadSample}>Cargar CSV</button>
        </div>
        <div className="actions-inline" style={{ marginTop: 8 }}>
          <label>
            Inicio
            <input type="date" value={filters.start} onChange={(e)=>setFilters({ ...filters, start: e.target.value })} />
          </label>
          <label>
            Fin
            <input type="date" value={filters.end} onChange={(e)=>setFilters({ ...filters, end: e.target.value })} />
          </label>
          <label>
            Símbolo
            <select value={filters.symbol} onChange={(e)=>setFilters({ ...filters, symbol: e.target.value })}>
              <option value="">Todos</option>
              {symbols.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Estrategia
            <select value={filters.strategy} onChange={(e)=>setFilters({ ...filters, strategy: e.target.value })}>
              <option value="">Todas</option>
              {strategies.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Comentario
            <input type="search" placeholder="Contiene…" value={filters.comment} onChange={(e)=>setFilters({ ...filters, comment: e.target.value })} />
          </label>
          <div className="actions-inline" style={{ gap: 6 }}>
            <button className="btn-secondary" onClick={()=>setPreset(7)}>Últimos 7</button>
            <button className="btn-secondary" onClick={()=>setPreset(30)}>Últimos 30</button>
          </div>
          <button className="btn-secondary" onClick={()=>setFilters({ start:'', end:'', symbol:'', strategy:'', comment:'' })}>Limpiar</button>
        </div>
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