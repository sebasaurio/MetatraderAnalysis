import React from 'react'
import { format } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, LineChart, Line, Tooltip, Legend } from 'recharts'
import { fmtCurrency, buildDayHistogram, buildSparklineData, buildWeekDailyPnl, buildWeekDailyStack } from './utils'
import { COLORS } from '../../shared/constants/colors'

export default function WeekDetailModal({
  weekDetail,
  onClose,
  weekFilter,
  setWeekFilter,
  weekChartMode,
  setWeekChartMode,
  weekStackMode,
  setWeekStackMode,
  isWeekCompact,
  setIsWeekCompact,
}) {
  if (!weekDetail) return null

  return (
    <div className="calendar-modal-overlay" onClick={onClose}>
      <div className="calendar-modal" onClick={(e) => e.stopPropagation()}>
        <div className="calendar-modal-header">
          <strong>Semana {weekDetail.index} · {format(weekDetail.start, 'dd MMM', { locale: esLocale })} – {format(weekDetail.end, 'dd MMM', { locale: esLocale })}</strong>
          <span style={{ marginLeft: 8, color: '#6b7280' }}>
            {weekDetail.trades} operaciones · {weekDetail.days} días · {weekDetail.pnl >= 0 ? '+' : ''}{fmtCurrency(weekDetail.pnl)}
          </span>
          <button onClick={onClose}>Cerrar</button>
        </div>
        <div className="calendar-modal-body">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
            <label style={{ fontSize: 12, color: '#6b7280' }}>Símbolo</label>
            <select value={weekFilter?.symbol || ''} onChange={(e) => setWeekFilter && setWeekFilter({ ...(weekFilter||{}), symbol: e.target.value })} style={{ fontSize: 12, padding: '4px 6px' }}>
              <option value="">Todos</option>
              {Array.from(new Set((weekDetail.items || []).map(t => t.symbol).filter(Boolean))).map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <label style={{ fontSize: 12, color: '#6b7280', marginLeft: 8 }}>Estrategia</label>
            <select value={weekFilter?.strategy || ''} onChange={(e) => setWeekFilter && setWeekFilter({ ...(weekFilter||{}), strategy: e.target.value })} style={{ fontSize: 12, padding: '4px 6px' }}>
              <option value="">Todas</option>
              {Array.from(new Set((weekDetail.items || []).map(t => t.strategy).filter(Boolean))).map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="mini-chart-wrap" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Distribución semanal</div>
              <div className="btn-group small" style={{ gap: 4 }}>
                <button className="btn-secondary small" onClick={() => setWeekChartMode && setWeekChartMode('hist')} style={{ fontSize: 12, fontWeight: (weekChartMode==='hist')?600:400 }}>
                  Histograma
                </button>
                <button className="btn-secondary small" onClick={() => setWeekChartMode && setWeekChartMode('spark')} style={{ fontSize: 12, fontWeight: (weekChartMode==='spark')?600:400 }}>
                  Sparkline
                </button>
                <button className="btn-secondary small" onClick={() => setWeekChartMode && setWeekChartMode('daily')} style={{ fontSize: 12, fontWeight: (weekChartMode==='daily')?600:400 }}>
                  P/L por día
                </button>
              </div>
            </div>
            {weekChartMode === 'hist' ? (
              <div style={{ width: '100%', height: 100 }}>
                <ResponsiveContainer>
                  <BarChart data={buildDayHistogram((weekDetail.items || []).filter(t => (!weekFilter?.symbol || t.symbol === weekFilter.symbol) && (!weekFilter?.strategy || t.strategy === weekFilter.strategy)))} margin={{ top: 4, right: 12, bottom: 0, left: 12 }}>
                    <XAxis dataKey='bin' hide />
                    <YAxis hide />
                    <Tooltip formatter={(val) => [val, 'Trades']} labelFormatter={(label, payload) => {
                      const p = payload && payload[0] && payload[0].payload
                      if (!p) return ''
                      return `${fmtCurrency(p.start)} – ${fmtCurrency(p.end)}`
                    }} />
                    <Bar dataKey='count' barSize={8}>
                      {(buildDayHistogram((weekDetail.items || []).filter(t => (!weekFilter?.symbol || t.symbol === weekFilter.symbol) && (!weekFilter?.strategy || t.strategy === weekFilter.strategy)))).map((d, i) => (
                        <Cell key={`w-${i}`} fill={d.center >= 0 ? '#10b981' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : weekChartMode === 'spark' ? (
              <div style={{ width: '100%', height: 100 }}>
                <ResponsiveContainer>
                  <LineChart data={buildSparklineData((weekDetail.items || []).filter(t => (!weekFilter?.symbol || t.symbol === weekFilter.symbol) && (!weekFilter?.strategy || t.strategy === weekFilter.strategy)))} margin={{ top: 4, right: 12, bottom: 0, left: 12 }}>
                    <XAxis dataKey='idx' hide />
                    <YAxis hide />
                    <Tooltip formatter={(val) => [fmtCurrency(val), 'P/L']} labelFormatter={(label, payload) => {
                      const p = payload && payload[0] && payload[0].payload
                      if (!p) return ''
                      return format(p.time, 'dd/MM HH:mm')
                    }} />
                    <Line type='monotone' dataKey='pnl' stroke='#3b82f6' strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ width: '100%', height: 100 }}>
                {weekChartMode === 'daily' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 6px' }}>
                    <span style={{ fontSize: 12, color: '#6b7280' }}>Apilar</span>
                    <div className="btn-group small" style={{ gap: 4 }}>
                      <button className="btn-secondary small" onClick={() => setWeekStackMode && setWeekStackMode('none')} style={{ fontSize: 12, fontWeight: (weekStackMode==='none')?600:400 }}>Ninguno</button>
                      <button className="btn-secondary small" onClick={() => setWeekStackMode && setWeekStackMode('symbol')} style={{ fontSize: 12, fontWeight: (weekStackMode==='symbol')?600:400 }}>Símbolo</button>
                      <button className="btn-secondary small" onClick={() => setWeekStackMode && setWeekStackMode('strategy')} style={{ fontSize: 12, fontWeight: (weekStackMode==='strategy')?600:400 }}>Estrategia</button>
                    </div>
                  </div>
                )}
                <ResponsiveContainer>
                  <BarChart data={(weekStackMode==='none' ? buildWeekDailyPnl((weekDetail.items || []).filter(t => (!weekFilter?.symbol || t.symbol === weekFilter.symbol) && (!weekFilter?.strategy || t.strategy === weekFilter.strategy))) : buildWeekDailyStack((weekDetail.items || []).filter(t => (!weekFilter?.symbol || t.symbol === weekFilter.symbol) && (!weekFilter?.strategy || t.strategy === weekFilter.strategy)), weekStackMode).data)} margin={{ top: 4, right: 12, bottom: 0, left: 12 }}>
                    <XAxis dataKey='label' />
                    <YAxis />
                    <Tooltip formatter={(val, name, ctx) => {
                      const p = ctx && ctx.payload
                      return [fmtCurrency(val), `P/L (${p?.count || 0} ops)`]
                    }} />
                    {weekStackMode !== 'none' ? (
                      <>
                        <Legend />
                        {buildWeekDailyStack((weekDetail.items || []).filter(t => (!weekFilter?.symbol || t.symbol === weekFilter.symbol) && (!weekFilter?.strategy || t.strategy === weekFilter.strategy)), weekStackMode).categories.map((c, idx) => (
                          <Bar key={c} dataKey={c} name={c} stackId='pnl' fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </>
                    ) : (
                      <Bar dataKey='pnl' barSize={10}>
                        {buildWeekDailyPnl((weekDetail.items || []).filter(t => (!weekFilter?.symbol || t.symbol === weekFilter.symbol) && (!weekFilter?.strategy || t.strategy === weekFilter.strategy))).map((d, i) => (
                          <Cell key={`wd-${i}`} fill={d.pnl >= 0 ? '#10b981' : '#ef4444'} />
                        ))}
                      </Bar>
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <div className="table-title" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0' }}>
            <svg className="metric-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="14" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/></svg>
            <div style={{ fontWeight: 600 }}>Detalle de operaciones</div>
            {isWeekCompact && (weekDetail?.items?.length || 0) > 10 && (
              <button className="btn-secondary small" style={{ marginLeft: 'auto' }} onClick={() => setIsWeekCompact && setIsWeekCompact(false)}>Expandir ({weekDetail.items.length})</button>
            )}
            {!isWeekCompact && (
              <button className="btn-secondary small" style={{ marginLeft: 'auto' }} onClick={() => setIsWeekCompact && setIsWeekCompact(true)}>Compactar</button>
            )}
          </div>
          <table className="table small" style={{ display: isWeekCompact ? 'table' : 'table' }}>
            <thead>
              <tr>
                <th>Símbolo</th>
                <th>Estrategia</th>
                <th>Apertura</th>
                <th>Cierre</th>
                <th>P/L</th>
              </tr>
            </thead>
            <tbody>
              {((weekDetail.items || []).slice(0, isWeekCompact ? 10 : (weekDetail.items?.length || 0))).map((t, idx) => (
                <tr key={t.ticket || idx}>
                  <td>{t.symbol}</td>
                  <td>{t.strategy}</td>
                  <td>{t.openTime ? format(t.openTime, 'dd/MM HH:mm') : ''}</td>
                  <td>{t.closeTime ? format(t.closeTime, 'dd/MM HH:mm') : ''}</td>
                  <td style={{ color: Number(t.netProfit || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                    {Number(t.netProfit || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {isWeekCompact && (weekDetail?.items?.length || 0) > 10 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn-secondary small" onClick={() => setIsWeekCompact && setIsWeekCompact(false)}>Expandir</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}