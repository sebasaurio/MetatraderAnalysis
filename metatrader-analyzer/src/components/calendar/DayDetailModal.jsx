import { format } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { BaseEChart } from '../charts/BaseEChart'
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
  onNavigateDay,
}) {
  if (!detailEvent) return null

  // Calculate stats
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
    <div className="calendar-modal-overlay" onClick={onClose}>
      <div className="calendar-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 900, width: '95%' }}>
        {/* Header */}
        <div className="calendar-modal-header" style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--panel)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div className="btn-group" style={{ gap: 0 }}>
              {onNavigateDay && (
                <button className="btn-secondary small" style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0 }} onClick={() => onNavigateDay(-1)} title="Día anterior">◀</button>
              )}
              {onNavigateDay && (
                <button className="btn-secondary small" style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0, borderLeft: 0 }} onClick={() => onNavigateDay(1)} title="Día siguiente">▶</button>
              )}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', lineHeight: 1.2, fontWeight: 800 }}>{format(detailEvent.start, 'PPP', { locale: esLocale })}</h3>
              <div style={{ fontSize: '0.875rem', color: 'var(--muted)', marginTop: 2, display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}>
                 <span>{detailEvent.resource?.count || 0} operaciones</span>
                 <span style={{ width: 4, height: 4, background: 'var(--border)', borderRadius: '50%' }} />
                 <span>{(winRate*100).toFixed(0)}% Win Rate</span>
              </div>
            </div>
          </div>
          
          <div style={{ textAlign: 'right' }}>
             <div style={{ fontSize: '1.75rem', fontWeight: 800, color: Number(detailEvent.resource?.pnl || 0) >= 0 ? '#10b981' : '#ef4444', lineHeight: 1 }}>
                {Number(detailEvent.resource?.pnl || 0) >= 0 ? '+' : ''}{fmtCurrency(Number(detailEvent.resource?.pnl || 0))}
             </div>
             <div style={{ display: 'flex', gap: 8, marginTop: 8, justifyContent: 'flex-end' }}>
                <button 
                  className="btn-text small" 
                  style={{ color: 'var(--muted)', fontSize: 12, fontWeight: 600 }}
                  onClick={() => { if (onFilterByDate) { try { const ds = format(detailEvent.start, 'yyyy-MM-dd'); onFilterByDate(ds); onClose(); } catch (e) { /* noop */ } } }}
                >
                  Filtrar tabla
                </button>
                <button className="btn-text small" style={{ color: 'var(--muted)', fontSize: 12, fontWeight: 600 }} onClick={onClose}>Cerrar</button>
             </div>
          </div>
        </div>

        <div className="calendar-modal-body" style={{ padding: '20px 24px', background: 'var(--bg)' }}>
          
          {/* Key Metrics Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 20 }}>
             <div className="metric-card-simple">
                <div className="label" style={{ fontWeight: 700 }}>Profit Factor</div>
                <div className="value" style={{ fontWeight: 700 }}>{Number.isFinite(profitFactor) ? profitFactor.toFixed(2) : '∞'}</div>
             </div>
             <div className="metric-card-simple">
                <div className="label" style={{ fontWeight: 700 }}>Expectativa</div>
                <div className="value" style={{ color: expectancy >= 0 ? '#065f46' : '#7f1d1d', fontWeight: 700 }}>{fmtCurrency(expectancy)}</div>
             </div>
             <div className="metric-card-simple">
                <div className="label" style={{ fontWeight: 700 }}>Comisiones</div>
                <div className="value text-muted" style={{ fontWeight: 700 }}>{fmtCurrency(totalFees)}</div>
             </div>
             <div className="metric-card-simple">
                <div className="label" style={{ fontWeight: 700 }}>Lotes</div>
                <div className="value text-muted" style={{ fontWeight: 700 }}>{(totalLots || 0).toFixed(2)}</div>
             </div>
             <div className="metric-card-simple">
                <div className="label" style={{ fontWeight: 700 }}>Duración Media</div>
                <div className="value text-muted" style={{ fontWeight: 700 }}>{(avgDurationHours || 0).toFixed(1)}h</div>
             </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
            {/* Chart Section */}
            <div className="panel" style={{ padding: 16, margin: 0, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>Distribución Intradía</div>
                  <div className="btn-group small" style={{ gap: 0 }}>
                    <button className={`btn small ${chartMode==='hist'?'active':''}`} onClick={() => setChartMode && setChartMode('hist')} style={{ borderRadius: '4px 0 0 4px', borderRight: 0, background: chartMode==='hist'?'#e5e7eb':'transparent' }}>
                      Histograma
                    </button>
                    <button className={`btn small ${chartMode==='spark'?'active':''}`} onClick={() => setChartMode && setChartMode('spark')} style={{ borderRadius: '0 4px 4px 0', background: chartMode==='spark'?'#e5e7eb':'transparent' }}>
                      Curva
                    </button>
                  </div>
                </div>
                {chartMode === 'hist' ? (
                  <div style={{ width: '100%', height: 120 }}>
                    <BaseEChart option={{
                        tooltip: {
                            trigger: 'item',
                            backgroundColor: 'var(--panel)',
                            borderColor: 'var(--border)',
                            textStyle: { color: 'var(--text)' },
                            formatter: (params) => {
                                const d = params.data;
                                return `${fmtCurrency(d.start)} – ${fmtCurrency(d.end)}<br/>${d.value} Trades`;
                            }
                        },
                        grid: { top: 4, right: 12, bottom: 0, left: 12, containLabel: false },
                        xAxis: { type: 'category', show: false, data: buildDayHistogram(items).map(d => d.bin) },
                        yAxis: { type: 'value', show: false },
                        series: [{
                            type: 'bar',
                            data: buildDayHistogram(items).map(d => ({
                                value: d.count,
                                start: d.start,
                                end: d.end,
                                itemStyle: { color: d.center >= 0 ? '#10b981' : '#ef4444' }
                            })),
                            barMaxWidth: 12
                        }]
                    }} height="100%" />
                  </div>
                ) : (
                  <div style={{ width: '100%', height: 120 }}>
                    <BaseEChart option={{
                        tooltip: {
                            trigger: 'axis',
                            backgroundColor: 'var(--panel)',
                            borderColor: 'var(--border)',
                            textStyle: { color: 'var(--text)' },
                            formatter: (params) => {
                                const p = params[0];
                                return `${format(p.data.time, 'HH:mm')}<br/>${fmtCurrency(p.value)} P/L`;
                            }
                        },
                        grid: { top: 4, right: 12, bottom: 0, left: 12, containLabel: false },
                        xAxis: { type: 'category', show: false, data: buildSparklineData(items).map(d => d.idx) },
                        yAxis: { type: 'value', show: false },
                        series: [{
                            type: 'line',
                            data: buildSparklineData(items).map(d => ({
                                value: d.pnl,
                                time: d.time
                            })),
                            smooth: true,
                            symbol: 'none',
                            lineStyle: { color: '#3b82f6', width: 2 }
                        }]
                    }} height="100%" />
                  </div>
                )}
            </div>

            {/* Top Stats Section */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="panel" style={{ padding: 12, margin: 0, flex: 1, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Estrategias</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {topStrategies.map(([s, c]) => (
                        <span
                          key={s}
                          className={`chip ${highlightStrategy === s ? 'chip-active' : ''}`}
                          onClick={() => setHighlightStrategy && setHighlightStrategy(prev => (prev === s ? '' : s))}
                          style={{ cursor: 'pointer', fontSize: 11, fontWeight: 600, background: highlightStrategy === s ? 'rgba(99,102,241,0.2)' : 'var(--border)', color: highlightStrategy === s ? 'var(--accent)' : 'var(--text)' }}
                        >
                          {s} <span style={{ opacity: 0.6, marginLeft: 3 }}>{c}</span>
                        </span>
                      ))}
                    </div>
                </div>
                 <div className="panel" style={{ padding: 12, margin: 0, flex: 1, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#6b7280', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Mejor / Peor</div>
                    {bestTrade && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                            <span style={{ color: '#10b981', fontWeight: 700 }}>Mejor</span>
                            <span style={{ fontWeight: 700 }}>{fmtCurrency(Number(bestTrade.netProfit || 0))}</span>
                        </div>
                    )}
                    {worstTrade && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span style={{ color: '#ef4444', fontWeight: 700 }}>Peor</span>
                            <span style={{ fontWeight: 700 }}>{fmtCurrency(Number(worstTrade.netProfit || 0))}</span>
                        </div>
                    )}
                </div>
            </div>
          </div>

          {/* Trade List */}
          <div className="panel" style={{ padding: 0, margin: 0, overflow: 'hidden', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--panel)' }}>
                <div style={{ fontWeight: 700 }}>Operaciones ({items.length})</div>
                <div className="btn-group small" style={{ gap: 0 }}>
                     <button className={`btn small`} onClick={() => setIsCompact(!isCompact)} style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: 4 }}>
                        {isCompact ? 'Expandir' : 'Compactar'}
                     </button>
                </div>
            </div>
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                <table className="table small" style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead style={{ position: 'sticky', top: 0, background: 'var(--panel)', zIndex: 10 }}>
                    <tr>
                        <th style={{ padding: '8px 16px', textAlign: 'left', fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>Símbolo</th>
                        <th style={{ padding: '8px 16px', textAlign: 'left', fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>Estrategia</th>
                        <th style={{ padding: '8px 16px', textAlign: 'left', fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>Tipo</th>
                        <th style={{ padding: '8px 16px', textAlign: 'right', fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>Hora</th>
                        <th style={{ padding: '8px 16px', textAlign: 'right', fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>P/L</th>
                    </tr>
                    </thead>
                    <tbody>
                    {items.slice(0, isCompact ? 10 : items.length).map((t, idx) => (
                        <tr key={t.ticket || idx} className={(highlightStrategy && t.strategy === highlightStrategy) ? 'row-highlight' : ''} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '8px 16px' }}>
                            <span style={{ fontWeight: 700 }}>{t.symbol}</span>
                            <div style={{ fontSize: 10, color: 'var(--muted)' }}>#{t.ticket}</div>
                        </td>
                        <td style={{ padding: '8px 16px', fontWeight: 600 }}>{t.strategy}</td>
                        <td style={{ padding: '8px 16px' }}>
                            <span className={`chip small ${t.operationType === 'buy' ? 'chip-blue' : 'chip-red'}`} style={{ padding: '2px 6px', fontSize: 10, fontWeight: 700 }}>
                                {t.operationType === 'buy' ? 'BUY' : 'SELL'}
                            </span>
                        </td>
                        <td style={{ padding: '8px 16px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                            {t.closeTime ? format(t.closeTime, 'HH:mm') : '-'}
                        </td>
                        <td style={{ padding: '8px 16px', textAlign: 'right', fontWeight: 700, color: Number(t.netProfit || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                            {fmtCurrency(Number(t.netProfit || 0))}
                        </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
                {isCompact && items.length > 10 && (
                    <div style={{ padding: 12, textAlign: 'center', borderTop: '1px solid var(--border)' }}>
                        <button className="btn-text small" onClick={() => setIsCompact(false)}>Ver {items.length - 10} más</button>
                    </div>
                )}
            </div>
          </div>
          
        </div>
      </div>
    </div>
  )
}