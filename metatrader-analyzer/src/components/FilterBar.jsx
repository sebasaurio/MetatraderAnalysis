import { useMemo } from 'react'
import { useStore } from '../store/useStore'

export default function FilterBar() {
  const { trades, filters, setFilters } = useStore()

  const symbols = useMemo(() => {
    const s = new Set()
    for (const t of trades) if (t.symbol) s.add(t.symbol)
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

  function clearFilters() {
    setFilters({ start: '', end: '', symbol: '', strategy: '', comment: '' })
  }

  return (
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
      <button className="btn-secondary" onClick={clearFilters}>Limpiar</button>
    </div>
  )
}