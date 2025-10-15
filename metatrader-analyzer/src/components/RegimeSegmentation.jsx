import React, { useMemo } from 'react'

function toSessionLabel(d) {
  if (!d) return 'Desconocido'
  const date = d instanceof Date ? d : new Date(d)
  const h = date.getHours?.() || 0
  // Sesiones derivadas (aproximación UTC): Asia 0–8, Europa 8–16, US 13–20
  if (h >= 0 && h < 8) return 'Asia'
  if (h >= 8 && h < 16) return 'Europa'
  if (h >= 13 && h < 20) return 'US'
  return 'Off-hours'
}

export default function RegimeSegmentation({ trades = [], selectedStrategies = [] }) {
  const set = useMemo(() => new Set(selectedStrategies || []), [selectedStrategies])
  const filtered = useMemo(() => trades.filter(t => set.size === 0 || set.has(t.strategy)), [trades, set])

  const bySymbol = useMemo(() => {
    const m = new Map()
    for (const t of filtered) {
      const k = t.symbol || '—'
      const row = m.get(k) || { symbol: k, trades: 0, pnl: 0 }
      row.trades += 1
      row.pnl += Number(t.netProfit || 0)
      m.set(k, row)
    }
    return Array.from(m.values()).sort((a,b)=>b.pnl - a.pnl)
  }, [filtered])

  const bySession = useMemo(() => {
    const m = new Map()
    for (const t of filtered) {
      const k = t.session || toSessionLabel(t.closeTime || t.openTime)
      const row = m.get(k) || { session: k, trades: 0, pnl: 0 }
      row.trades += 1
      row.pnl += Number(t.netProfit || 0)
      m.set(k, row)
    }
    return Array.from(m.values()).sort((a,b)=>b.pnl - a.pnl)
  }, [filtered])

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <section className="panel">
        <h3>Por símbolo</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Símbolo</th>
                <th>Trades</th>
                <th>PNL</th>
              </tr>
            </thead>
            <tbody>
              {bySymbol.map(r => (
                <tr key={r.symbol}>
                  <td>{r.symbol}</td>
                  <td>{r.trades}</td>
                  <td className={r.pnl >= 0 ? 'pos' : 'neg'}>{r.pnl.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h3>Por sesión</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Sesión</th>
                <th>Trades</th>
                <th>PNL</th>
              </tr>
            </thead>
            <tbody>
              {bySession.map(r => (
                <tr key={r.session}>
                  <td>{r.session}</td>
                  <td>{r.trades}</td>
                  <td className={r.pnl >= 0 ? 'pos' : 'neg'}>{r.pnl.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}