import { format } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, LineChart, Line, Tooltip } from 'recharts'
import { fmtCurrency, buildDayHistogram, buildSparklineData } from './utils'

export default function DayDetailModal({
  detailEvent,
  isCompact,
  setIsCompact,
  chartMode,
  setChartMode,
  highlightStrategy,
  setHighlightStrategy,
  onClose,
  onFilterByDate,
}) {
  if (!detailEvent) return null

  return (
    <div className="calendar-modal-overlay" onClick={onClose}>
      <div className="calendar-modal" onClick={(e) => e.stopPropagation()}>
        <div className="calendar-modal-header" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 16 }}>{format(detailEvent.start, 'PPP', { locale: esLocale })}</strong>
          <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            <span className="chip chip-muted">
              {(detailEvent.resource?.count || 0)} operaciones
            </span>
            <span className={`chip ${Number(detailEvent.resource?.pnl || 0) >= 0 ? 'chip-pnl-pos' : 'chip-pnl-neg'}`}>
              {Number(detailEvent.resource?.pnl || 0) >= 0 ? '+' : ''}{Number(detailEvent.resource?.pnl || 0).toFixed(2)} P/L
            </span>
          </div>
          <div style={{ marginLeft: 'auto', display: 'inline-flex', gap: 8 }}>
            <div className="btn-group small" style={{ gap: 4 }}>
              <button className="btn small" onClick={() => setIsCompact(true)} style={{ background: isCompact ? '#f3f4f6' : 'transparent', border: '1px solid #e5e7eb', padding: '2px 6px', borderRadius: 4, fontSize: 12, fontWeight: isCompact?600:400 }}>
                Compacta
              </button>
              <button className="btn small" onClick={() => setIsCompact(false)} style={{ background: !isCompact ? '#f3f4f6' : 'transparent', border: '1px solid #e5e7eb', padding: '2px 6px', borderRadius: 4, fontSize: 12, fontWeight: !isCompact?600:400 }}>
                Extendida
              </button>
            </div>
            <button
              className="btn-secondary"
              onClick={() => { if (onFilterByDate) { try { const ds = format(detailEvent.start, 'yyyy-MM-dd'); onFilterByDate(ds) } catch (e) { /* noop */ } } }}
            >
              Filtrar tabla por este día
            </button>
            <button onClick={onClose}>Cerrar</button>
          </div>
        </div>
        <div className="calendar-modal-body">
          {(() => {
            const items = detailEvent?.resource?.items || []
            const total = items.length
            const winsArr = items.filter(t => Number(t.netProfit || 0) > 0)
            const lossesArr = items.filter(t => Number(t.netProfit || 0) < 0)
            const wins = winsArr.length
            const losses = lossesArr.length
            const sumWins = winsArr.reduce((a, b) => a + Number(b.netProfit || 0), 0)
            const sumLosses = lossesArr.reduce((a, b) => a + Number(b.netProfit || 0), 0)
            const totalNet = items.reduce((a, b) => a + Number(b.netProfit || 0), 0)
            const winRate = total ? wins / total : 0
            const profitFactor = losses ? sumWins / Math.abs(sumLosses) : Infinity
            const expectancy = total ? totalNet / total : 0
            const sumDuration = items.reduce((acc, t) => {
              const dh = Number(t.durationHours || 0)
              if (Number.isFinite(dh) && dh > 0) return acc + dh
              const o = t.openTime, c = t.closeTime
              const calc = (o && c && o.getTime && c.getTime) ? Math.max(0, (c.getTime() - o.getTime()) / 3600000) : 0
              return acc + calc
            }, 0)
            const avgDurationHours = total ? (sumDuration / total) : 0
            const totalFees = items.reduce((a, b) => a + Number(b.commission || 0) + Number(b.swap || 0), 0)
            const totalLots = items.reduce((a, b) => a + Number(b.lots || 0), 0)
            const totalPips = items.reduce((a, b) => a + Number(b.pips || 0), 0)
            const bestTrade = items.reduce((best, t) => (best == null || Number(t.netProfit || 0) > Number(best.netProfit || 0)) ? t : best, null)
            const worstTrade = items.reduce((worst, t) => (worst == null || Number(t.netProfit || 0) < Number(worst.netProfit || 0)) ? t : worst, null)
            const bySymbol = items.reduce((m, t) => { const k = t.symbol || '—'; m.set(k, (m.get(k) || 0) + 1); return m }, new Map())
            const byStrategy = items.reduce((m, t) => { const k = t.strategy || '—'; m.set(k, (m.get(k) || 0) + 1); return m }, new Map())
            const topSymbols = Array.from(bySymbol.entries()).sort((a,b)=>b[1]-a[1]).slice(0,5)
            const topStrategies = Array.from(byStrategy.entries()).sort((a,b)=>b[1]-a[1]).slice(0,5)
            return (
              <div className="metrics-card" style={{ marginBottom: 12 }}>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>Resumen del día</div>
                <div className="metrics-grid">
                  <div className="metric">
                    <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></svg> Tasa de aciertos (WR)</div>
                    <div className="metric-value">{(winRate*100).toFixed(2)}%</div>
                  </div>
                  <div className="metric">
                    <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/><path d="M12 8v8"/></svg> Factor de beneficio (PF)</div>
                    <div className="metric-value">{Number.isFinite(profitFactor) ? profitFactor.toFixed(2) : '∞'}</div>
                  </div>
                  <div className="metric">
                    <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3 7h7l-5.5 4 2.5 7-6-4-6 4 2.5-7L2 9h7z"/></svg> Expectativa</div>
                    <div className="metric-value" style={{ color: expectancy >= 0 ? '#065f46' : '#7f1d1d' }}>{fmtCurrency(expectancy)}</div>
                  </div>
                  <div className="metric">
                    <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> Duración media (h)</div>
                    <div className="metric-value">{(avgDurationHours || 0).toFixed(2)}</div>
                  </div>
                  <div className="metric">
                    <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M16 12c0 2.21-1.79 4-4 4s-4-1.79-4-4"/></svg> Comisión + Swap</div>
                    <div className="metric-value" style={{ color: totalFees >= 0 ? '#7f1d1d' : '#065f46' }}>{fmtCurrency(totalFees)}</div>
                  </div>
                  <div className="metric">
                    <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16"/><path d="M12 4v16"/></svg> Lotes · Pips</div>
                    <div className="metric-value">{(totalLots || 0).toFixed(2)} · {(totalPips || 0).toFixed(2)}</div>
                  </div>
                  {bestTrade && (
                    <div className="metric">
                      <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3 7h7l-5.5 4 2.5 7-6-4-6 4 2.5-7L2 9h7z"/></svg> Mejor operación</div>
                      <div className="metric-value" style={{ color: '#065f46' }}>
                        <span style={{ display: 'inline-block', marginRight: 6, padding: '2px 8px', borderRadius: 999, background: '#f3f4f6', border: '1px solid #e5e7eb', color: '#374151' }}>#{String(bestTrade.ticket || '')}</span>
                        {fmtCurrency(Number(bestTrade.netProfit || 0))}
                      </div>
                    </div>
                  )}
                  {worstTrade && (
                    <div className="metric">
                      <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3 7h7l-5.5 4 2.5 7-6-4-6 4 2.5-7L2 9h7z"/></svg> Peor operación</div>
                      <div className="metric-value" style={{ color: '#7f1d1d' }}>
                        <span style={{ display: 'inline-block', marginRight: 6, padding: '2px 8px', borderRadius: 999, background: '#f3f4f6', border: '1px solid #e5e7eb', color: '#374151' }}>#{String(worstTrade.ticket || '')}</span>
                        {fmtCurrency(Number(worstTrade.netProfit || 0))}
                      </div>
                    </div>
                  )}
                  <div className="metric">
                    <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/></svg> Símbolos más utilizados</div>
                    <div className="metric-value" style={{ fontSize: 12 }}>
                      {topSymbols.map(([s, c]) => (
                        <span key={s} className="chip chip-muted" style={{ marginRight: 6, marginBottom: 4 }}>{s} · {c}</span>
                      ))}
                    </div>
                  </div>
                  <div className="metric">
                    <div className="metric-label"><svg className="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8l4 4-4 4-4-4 4-4z"/></svg> Estrategias más utilizadas</div>
                    <div className="metric-value" style={{ fontSize: 12 }}>
                      {topStrategies.map(([s, c]) => (
                        <span
                          key={s}
                          className={`chip chip-muted ${highlightStrategy === s ? 'chip-active' : ''}`}
                          onClick={() => setHighlightStrategy && setHighlightStrategy(prev => (prev === s ? '' : s))}
                          style={{ marginRight: 6, marginBottom: 4, cursor: 'pointer', userSelect: 'none' }}
                          title={highlightStrategy === s ? 'Quitar destacado' : 'Destacar en la tabla'}
                        >
                          {s} · {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })()}
          <div className="mini-chart-wrap" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Distribución P/L del día</div>
              <div className="btn-group small" style={{ gap: 4 }}>
                <button className="btn small" onClick={() => setChartMode && setChartMode('hist')} style={{ background: '#f3f4f6', border: '1px solid #e5e7eb', padding: '2px 6px', borderRadius: 4, fontSize: 12, fontWeight: chartMode==='hist'?600:400 }}>
                  Histograma
                </button>
                <button className="btn small" onClick={() => setChartMode && setChartMode('spark')} style={{ background: '#f3f4f6', border: '1px solid #e5e7eb', padding: '2px 6px', borderRadius: 4, fontSize: 12, fontWeight: chartMode==='spark'?600:400 }}>
                  Sparkline
                </button>
              </div>
            </div>
            {chartMode === 'hist' ? (
              <div style={{ width: '100%', height: 80 }}>
                <ResponsiveContainer>
                  <BarChart data={buildDayHistogram(detailEvent.resource?.items || [])} margin={{ top: 4, right: 12, bottom: 0, left: 12 }}>
                    <XAxis dataKey='bin' hide />
                    <YAxis hide />
                    <Tooltip formatter={(val) => [val, 'Trades']} labelFormatter={(label, payload) => {
                      const p = payload && payload[0] && payload[0].payload
                      if (!p) return ''
                      return `${fmtCurrency(p.start)} – ${fmtCurrency(p.end)}`
                    }} />
                    <Bar dataKey='count' barSize={8}>
                      {(buildDayHistogram(detailEvent.resource?.items || [])).map((d, i) => (
                        <Cell key={`m-${i}`} fill={d.center >= 0 ? '#10b981' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ width: '100%', height: 80 }}>
                <ResponsiveContainer>
                  <LineChart data={buildSparklineData(detailEvent.resource?.items || [])} margin={{ top: 4, right: 12, bottom: 0, left: 12 }}>
                    <XAxis dataKey='idx' hide />
                    <YAxis hide />
                    <Tooltip formatter={(val) => [fmtCurrency(val), 'P/L']} labelFormatter={(label, payload) => {
                      const p = payload && payload[0] && payload[0].payload
                      if (!p) return ''
                      return format(p.time, 'HH:mm')
                    }} />
                    <Line type='monotone' dataKey='pnl' stroke='#3b82f6' strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <div className="table-title" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0' }}>
            <svg className="metric-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="14" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/></svg>
            <div style={{ fontWeight: 600 }}>Detalle de operaciones</div>
            {isCompact && (detailEvent?.resource?.items?.length || 0) > 10 && (
              <button className="btn-secondary small" style={{ marginLeft: 'auto' }} onClick={() => setIsCompact(false)}>Expandir ({detailEvent.resource.items.length})</button>
            )}
            {!isCompact && (
              <button className="btn-secondary small" style={{ marginLeft: 'auto' }} onClick={() => setIsCompact(true)}>Compactar</button>
            )}
          </div>
          <table className="table small" style={{ display: isCompact ? 'table' : 'table' }}>
            <thead>
              <tr>
                <th>Símbolo</th>
                <th>Estrategia</th>
                <th>Tipo</th>
                <th>Apertura</th>
                <th>Cierre</th>
                <th>P/L</th>
              </tr>
            </thead>
            <tbody>
              {((detailEvent.resource?.items || []).slice(0, isCompact ? 10 : (detailEvent.resource?.items?.length || 0))).map((t, idx) => (
                <tr key={t.ticket || idx} className={(highlightStrategy && t.strategy === highlightStrategy) ? 'row-highlight' : ''}>
                  <td>{t.symbol}</td>
                  <td>{t.strategy}</td>
                  <td>{t.operationType === 'buy' ? 'Compra' : t.operationType === 'sell' ? 'Venta' : 'Todos'}</td>
                  <td>{t.openTime ? format(t.openTime, 'dd/MM HH:mm') : ''}</td>
                  <td>{t.closeTime ? format(t.closeTime, 'dd/MM HH:mm') : ''}</td>
                  <td style={{ color: Number(t.netProfit || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                    {Number(t.netProfit || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {isCompact && (detailEvent?.resource?.items?.length || 0) > 10 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn-secondary small" onClick={() => setIsCompact(false)}>Expandir</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}