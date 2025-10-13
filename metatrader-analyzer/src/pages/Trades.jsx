import React, { useMemo } from 'react'
import { useStore } from '../store/useStore'
import Card from '../components/ui/Card'
import MonthlyTradesCalendar from '../components/MonthlyTradesCalendar'
import TradesTable from '../components/TradesTable'
import { selectFilteredTrades } from '../features/trades/selectors'

export default function Trades() {
  const { trades, headers, rawByTicket, filters, setFilters, selectedStrategies } = useStore()

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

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

  function setPreset(days) {
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - (days - 1))
    const toStr = (d) => d.toISOString().slice(0,10)
    setFilters({ ...filters, start: toStr(start), end: toStr(end) })
  }

  return (
    <>
      <header className="header">
        <h1>Trades</h1>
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
      </header>
      <div className="charts-rows">
          <MonthlyTradesCalendar
            trades={filteredTrades}
            onFilterByDate={(ds) => setFilters({ ...filters, start: ds, end: ds })}
          />
          <div className="table-wrap">
            <TradesTable trades={filteredTrades} headers={headers} rawByTicket={rawByTicket} />
          </div>
      </div>
    </>
  )
}