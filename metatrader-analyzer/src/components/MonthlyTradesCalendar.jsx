import React, { useMemo, useState } from 'react'
import { Calendar, dateFnsLocalizer } from 'react-big-calendar'
import {
  format,
  parse,
  startOfWeek,
  getDay,
  setMonth,
  setYear,
  getMonth,
  getYear,
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
  endOfWeek,
  addDays,
} from 'date-fns'
import esLocale from 'date-fns/locale/es'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, LineChart, Line, Tooltip } from 'recharts'

const locales = { es: esLocale }
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales,
})

function buildDailyEvents(trades = []) {
  const byDay = new Map()
  for (const t of trades) {
    const d = (t.closeTime || t.openTime)
    if (!d) continue
    const date = d instanceof Date ? d : new Date(d)
    const key = format(date, 'yyyy-MM-dd')
    const obj = byDay.get(key) || { count: 0, pnl: 0, date, breakdown: new Map(), items: [] }
    obj.count += 1
    const pnl = Number(t.netProfit || 0)
    obj.pnl += pnl
    const strat = t.strategy || 'Sin estrategia'
    const sb = obj.breakdown.get(strat) || { strategy: strat, count: 0, pnl: 0 }
    sb.count += 1
    sb.pnl += pnl
    obj.breakdown.set(strat, sb)
    obj.items.push(t)
    byDay.set(key, obj)
  }
  // Convert to all-day events per date
  return Array.from(byDay.values()).map(({ count, pnl, date, breakdown, items }) => ({
    id: `daily-${format(date, 'yyyy-MM-dd')}`,
    title: `${count} trades • ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}`,
    start: startOfDay(date),
    end: endOfDay(date),
    allDay: true,
    resource: { count, pnl, date, breakdown: Array.from(breakdown.values()), items },
  }))
}

const fmtCurrency = (val) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(val || 0))

function chooseBins(n) {
  const nn = Math.max(1, Number(n || 0))
  const sturges = Math.ceil(Math.log2(nn)) + 1
  return Math.max(5, Math.min(20, sturges))
}

function buildDayHistogram(items = [], bins) {
  const vals = items.map(t => Number(t.netProfit || 0)).filter(v => Number.isFinite(v))
  if (!vals.length) return []
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  if (min === max) {
    return [{ bin: 0, count: vals.length, center: min, start: min, end: max }]
  }
  const B = Math.max(1, Number(bins || chooseBins(vals.length)))
  const width = (max - min) / B
  const binsArr = Array.from({ length: B }, (_, i) => ({ bin: i, count: 0, start: min + width * i, end: min + width * (i + 1), center: min + width * (i + 0.5) }))
  for (const v of vals) {
    let i = Math.floor((v - min) / width)
    if (i < 0) i = 0
    if (i >= B) i = B - 1
    binsArr[i].count += 1
  }
  return binsArr
}

function buildSparklineData(items = []) {
  const arr = items
    .map(t => ({ time: (t.closeTime || t.openTime), pnl: Number(t.netProfit || 0) }))
    .filter(v => v.time)
    .map(v => ({ time: v.time instanceof Date ? v.time : new Date(v.time), pnl: v.pnl }))
    .filter(v => v.time && Number.isFinite(v.pnl))
    .sort((a, b) => a.time - b.time)
  return arr.map((v, i) => ({ idx: i + 1, time: v.time, pnl: v.pnl }))
}

function buildWeekSummaries(events, date) {
  const m = getMonth(date)
  const y = getYear(date)
  const monthStart = startOfMonth(date)
  const monthEnd = endOfMonth(date)
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
  const weeks = []
  let ws = gridStart
  while (ws <= gridEnd) {
    const we = addDays(ws, 6)
    const evs = events.filter(e => e.start >= ws && e.start <= we && getMonth(e.start) === m && getYear(e.start) === y)
    const pnl = evs.reduce((acc, e) => acc + Number(e?.resource?.pnl || 0), 0)
    const daysSet = new Set(evs.map(e => format(e.start, 'yyyy-MM-dd')))
    const trades = evs.reduce((acc, e) => acc + Number(e?.resource?.count || 0), 0)
    const items = evs.flatMap(e => e?.resource?.items || [])
    weeks.push({ start: ws, end: we, pnl, days: daysSet.size, trades, items })
    ws = addDays(ws, 7)
  }
  return weeks
}

export default function MonthlyTradesCalendar({ trades = [], onFilterByDate }) {
  const events = useMemo(() => buildDailyEvents(trades), [trades])
  const [date, setDate] = useState(new Date())
  const [detailEvent, setDetailEvent] = useState(null)
  const [chartMode, setChartMode] = useState('hist')
  const [isCompact, setIsCompact] = useState(true)
  const [isWeekCompact, setIsWeekCompact] = useState(true)
  const weekSummaries = useMemo(() => buildWeekSummaries(events, date), [events, date])
  const [weekDetail, setWeekDetail] = useState(null)
  const [weekFilter, setWeekFilter] = useState({ symbol: '', strategy: '' })
  const [weekChartMode, setWeekChartMode] = useState('hist')

  const monthSummary = useMemo(() => {
    const m = getMonth(date)
    const y = getYear(date)
    return events
      .filter(e => getMonth(e.start) === m && getYear(e.start) === y)
      .reduce((acc, e) => {
        acc.count += e?.resource?.count || 0
        acc.pnl += e?.resource?.pnl || 0
        return acc
      }, { count: 0, pnl: 0 })
  }, [events, date])

  const eventPropGetter = (event) => {
    const pnl = Number(event?.resource?.pnl || 0)
    // Escala de intensidad según magnitud relativa del P/L del mes visible
    const m = getMonth(date)
    const y = getYear(date)
    const monthlyMax = events
      .filter(e => getMonth(e.start) === m && getYear(e.start) === y)
      .reduce((acc, e) => Math.max(acc, Math.abs(Number(e?.resource?.pnl || 0))), 0)
    const base = Math.abs(pnl)
    const denom = monthlyMax || (base || 1)
    const ratio = Math.min(base / denom, 1)
    const alpha = 0.15 + ratio * 0.55 // 0.15–0.7
    const bg = pnl >= 0 ? `rgba(16,185,129,${alpha})` : `rgba(239,68,68,${alpha})`
    return {
      style: {
        backgroundColor: bg,
        border: `1px solid ${pnl >= 0 ? 'rgba(16,185,129,0.7)' : 'rgba(239,68,68,0.7)'}`,
        color: '#111',
        borderRadius: 8,
        padding: '2px 6px',
      }
    }
  }

  const EventWithTooltip = ({ event }) => {
    const breakdown = event?.resource?.breakdown || []
    const items = event?.resource?.items || []
    const bySymbol = new Map()
    for (const t of items) {
      const k = t.symbol || '—'
      const obj = bySymbol.get(k) || { symbol: k, count: 0, pnl: 0 }
      obj.count += 1
      obj.pnl += Number(t.netProfit || 0)
      bySymbol.set(k, obj)
    }
    const topSymbols = Array.from(bySymbol.values()).sort((a, b) => b.count - a.count).slice(0, 3)
    const histData = buildDayHistogram(items)
    return (
      <div className='event-tooltip'>
        <span>{event.title}</span>
        <div className='event-tooltip-content'>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Estrategias</div>
          {breakdown.map(b => (
            <div key={b.strategy}>
              {b.strategy}: {b.count} • {b.pnl >= 0 ? '+' : ''}{b.pnl.toFixed(2)}
            </div>
          ))}
          <div style={{ fontWeight: 600, margin: '8px 0 6px' }}>Símbolos top</div>
          {topSymbols.map(s => (
            <div key={s.symbol}>
              {s.symbol}: {s.count} • {s.pnl >= 0 ? '+' : ''}{s.pnl.toFixed(2)}
            </div>
          ))}
          {histData.length > 0 && (
            <>
              <div style={{ fontWeight: 600, margin: '8px 0 6px' }}>Distribución P/L del día</div>
              <div style={{ width: 180, height: 60 }}>
                <ResponsiveContainer>
                  <BarChart data={histData} margin={{ top: 2, right: 6, bottom: 0, left: 6 }}>
                    <XAxis dataKey='bin' hide />
                    <YAxis hide />
                    <Tooltip formatter={(val) => [val, 'Trades']} labelFormatter={(label, payload) => {
                      const p = payload && payload[0] && payload[0].payload
                      if (!p) return ''
                      return `${fmtCurrency(p.start)} – ${fmtCurrency(p.end)}`
                    }} />
                    <Bar dataKey='count' barSize={6}>
                      {histData.map((d, i) => (
                        <Cell key={`c-${i}`} fill={d.center >= 0 ? '#10b981' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  const Toolbar = ({ date, onNavigate }) => {
    const currentYear = getYear(date)
    const years = Array.from({ length: 11 }, (_, i) => currentYear - 5 + i)
    const months = Array.from({ length: 12 }, (_, m) => ({ value: m, label: format(new Date(2020, m, 1), 'LLLL', { locale: esLocale }) }))

    const onChangeMonth = (e) => {
      const next = setMonth(date, Number(e.target.value))
      onNavigate('DATE', next)
    }
    const onChangeYear = (e) => {
      const next = setYear(date, Number(e.target.value))
      onNavigate('DATE', next)
    }
    return (
      <div className="rbc-toolbar custom-toolbar">
        <div className="rbc-btn-group">
          <button type="button" onClick={() => onNavigate('TODAY')}>Hoy</button>
          <button type="button" onClick={() => onNavigate('PREV')}>◀</button>
          <button type="button" onClick={() => onNavigate('NEXT')}>▶</button>
        </div>
        <span className="rbc-toolbar-label">{format(date, 'LLLL yyyy', { locale: esLocale })}</span>
        <div className="rbc-btn-group">
          <select value={getMonth(date)} onChange={onChangeMonth}>
            {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select value={getYear(date)} onChange={onChangeYear}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>
    )
  }

  return (
    <section className="panel">
      <h2>Calendario mensual de Trades</h2>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <strong>Resumen mensual:</strong>
          <span style={{ marginLeft: 8 }}>
            {format(date, 'LLLL yyyy', { locale: esLocale })} · {monthSummary.count} operaciones · {monthSummary.pnl >= 0 ? '+' : ''}{monthSummary.pnl.toFixed(2)}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: 2, backgroundColor: 'rgba(16,185,129,0.4)', border: '1px solid rgba(16,185,129,0.7)' }}></span>
            Positivo
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: 2, backgroundColor: 'rgba(239,68,68,0.4)', border: '1px solid rgba(239,68,68,0.7)' }}></span>
            Negativo
          </span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ flex: 1, width: '100%', height: '80vh' }}>
          <Calendar
            localizer={localizer}
            events={events}
            defaultView="month"
            views={['month']}
            popup
            date={date}
            onNavigate={(newDate) => setDate(newDate)}
            components={{ toolbar: Toolbar, event: EventWithTooltip }}
            toolbar
            drilldownView="day"
            eventPropGetter={eventPropGetter}
            onSelectEvent={(ev) => setDetailEvent(ev)}
          />
        </div>
        <div style={{ width: 220, height: '80vh', display: 'grid', gridTemplateRows: `repeat(${weekSummaries.length}, 1fr)`, gap: 12 }}>
          {weekSummaries.map((w, idx) => (
            <div
              key={idx}
              onClick={() => { setWeekDetail({ ...w, index: idx + 1 }); setWeekFilter && setWeekFilter({ symbol: '', strategy: '' }); setWeekChartMode && setWeekChartMode('hist'); }}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #e5e7eb', borderRadius: 12, padding: '12px', background: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,0.06)', cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 12, color: '#6b7280' }}>Week {idx + 1}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <span style={{ fontSize: 12, padding: '2px 6px', borderRadius: 999, background: '#f3f4f6', border: '1px solid #e5e7eb', color: w.pnl >= 0 ? '#065f46' : '#7f1d1d' }}>
                    {w.pnl >= 0 ? '+' : ''}{fmtCurrency(w.pnl)}
                  </span>
                  <span style={{ fontSize: 12, padding: '2px 6px', borderRadius: 999, background: '#f3f4f6', border: '1px solid #e5e7eb', color: '#374151' }}>
                    {w.trades} trades
                  </span>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 600, color: w.pnl >= 0 ? '#10b981' : '#ef4444' }}>{w.pnl >= 0 ? '+' : ''}{fmtCurrency(w.pnl)}</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>{w.days} días</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {detailEvent && (
        <div className="calendar-modal-overlay" onClick={() => setDetailEvent(null)}>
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
                <button onClick={() => setDetailEvent(null)}>Cerrar</button>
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
                          <span key={s} className="chip chip-muted" style={{ marginRight: 6, marginBottom: 4 }}>{s} · {c}</span>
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
                    <button className="btn small" onClick={() => setChartMode('hist')} style={{ background: '#f3f4f6', border: '1px solid #e5e7eb', padding: '2px 6px', borderRadius: 4, fontSize: 12, fontWeight: chartMode==='hist'?600:400 }}>
                      Histograma
                    </button>
                    <button className="btn small" onClick={() => setChartMode('spark')} style={{ background: '#f3f4f6', border: '1px solid #e5e7eb', padding: '2px 6px', borderRadius: 4, fontSize: 12, fontWeight: chartMode==='spark'?600:400 }}>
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
                    <th>Apertura</th>
                    <th>Cierre</th>
                    <th>P/L</th>
                  </tr>
                </thead>
                <tbody>
                  {((detailEvent.resource?.items || []).slice(0, isCompact ? 10 : (detailEvent.resource?.items?.length || 0))).map((t, idx) => (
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
              {isCompact && (detailEvent?.resource?.items?.length || 0) > 10 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                  <button className="btn-secondary small" onClick={() => setIsCompact(false)}>Expandir</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {weekDetail && (
        <div className="calendar-modal-overlay" onClick={() => setWeekDetail(null)}>
          <div className="calendar-modal" onClick={(e) => e.stopPropagation()}>
            <div className="calendar-modal-header">
              <strong>Semana {weekDetail.index} · {format(weekDetail.start, 'dd MMM', { locale: esLocale })} – {format(weekDetail.end, 'dd MMM', { locale: esLocale })}</strong>
              <span style={{ marginLeft: 8, color: '#6b7280' }}>
                {weekDetail.trades} operaciones · {weekDetail.days} días · {weekDetail.pnl >= 0 ? '+' : ''}{fmtCurrency(weekDetail.pnl)}
              </span>
              <button onClick={() => setWeekDetail(null)}>Cerrar</button>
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
                ) : (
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
                )}
              </div>
              <div className="table-title" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0' }}>
                <svg className="metric-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="14" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/></svg>
                <div style={{ fontWeight: 600 }}>Detalle de operaciones</div>
                {isWeekCompact && (weekDetail?.items?.length || 0) > 10 && (
                  <button className="btn-secondary small" style={{ marginLeft: 'auto' }} onClick={() => setIsWeekCompact(false)}>Expandir ({weekDetail.items.length})</button>
                )}
                {!isWeekCompact && (
                  <button className="btn-secondary small" style={{ marginLeft: 'auto' }} onClick={() => setIsWeekCompact(true)}>Compactar</button>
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
                  <button className="btn-secondary small" onClick={() => setIsWeekCompact(false)}>Expandir</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}