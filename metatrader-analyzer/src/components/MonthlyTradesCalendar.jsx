import { useMemo, useState, useEffect } from 'react'
import { Calendar, dateFnsLocalizer } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay, getMonth, getYear } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import 'react-big-calendar/lib/css/react-big-calendar.css'

import EventWithTooltip from './calendar/EventWithTooltip'
import Toolbar from './calendar/Toolbar'
import WeekSidebar from './calendar/WeekSidebar'
import DayDetailModal from './calendar/DayDetailModal'
import WeekDetailModal from './calendar/WeekDetailModal'
import YearlyHeatmap from './calendar/YearlyHeatmap'
import { buildDailyEvents, buildWeekSummaries, fmtCurrency } from './calendar/utils'

const locales = { es: esLocale }
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales,
})

export default function MonthlyTradesCalendar({ trades = [], onFilterByDate }) {
  const events = useMemo(() => buildDailyEvents(trades), [trades])
  const [date, setDate] = useState(new Date())
  const [detailEvent, setDetailEvent] = useState(null)
  const [chartMode, setChartMode] = useState('hist')
  const [isCompact, setIsCompact] = useState(true)
  const [isWeekCompact, setIsWeekCompact] = useState(true)
  const [highlightStrategy, setHighlightStrategy] = useState('')
  const weekSummaries = useMemo(() => buildWeekSummaries(events, date), [events, date])
  const [weekDetail, setWeekDetail] = useState(null)
  const [weekFilter, setWeekFilter] = useState({ symbol: '', strategy: '' })
  const [weekChartMode, setWeekChartMode] = useState('hist')
  const [weekStackMode, setWeekStackMode] = useState('none') // none | symbol | strategy

  useEffect(() => {
    setHighlightStrategy('')
  }, [detailEvent])

  const monthSummary = useMemo(() => {
    const m = getMonth(date)
    const y = getYear(date)
    const monthEvents = events.filter(e => getMonth(e.start) === m && getYear(e.start) === y)
    
    let count = 0
    let pnl = 0
    let wins = 0
    
    for (const e of monthEvents) {
        const items = e?.resource?.items || []
        count += items.length
        pnl += e?.resource?.pnl || 0
        wins += items.filter(t => (t.netProfit || 0) > 0).length
    }
    
    return { count, pnl, wins }
  }, [events, date])

  const eventPropGetter = (event) => {
    const pnl = Number(event?.resource?.pnl || 0)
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
        color: '#1f2937',
        borderRadius: 8,
        padding: '2px 6px',
        fontWeight: 'bold',
      }
    }
  }

  const handleNavigateDay = (direction) => {
    if (!detailEvent) return
    const currentStart = detailEvent.start.getTime()
    // Find previous or next event
    // Sort events by date just in case
    const sortedEvents = [...events].sort((a, b) => a.start.getTime() - b.start.getTime())
    const idx = sortedEvents.findIndex(e => e.start.getTime() === currentStart)
    if (idx === -1) return

    const nextIdx = idx + direction
    if (nextIdx >= 0 && nextIdx < sortedEvents.length) {
      setDetailEvent(sortedEvents[nextIdx])
    }
  }

  return (
    <section className="panel">
      <h2>Calendario mensual de Trades</h2>
      <YearlyHeatmap trades={trades} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <strong>Resumen mensual:</strong>
          <span style={{ marginLeft: 8, fontWeight: 'bold' }}>
            {format(date, 'LLLL yyyy', { locale: esLocale })} · {monthSummary.count} operaciones · {monthSummary.count > 0 ? ((monthSummary.wins / monthSummary.count) * 100).toFixed(0) : 0}% WR · {monthSummary.pnl >= 0 ? '+' : ''}{fmtCurrency(monthSummary.pnl)}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 'bold' }}>
            <span style={{ width: 12, height: 12, borderRadius: 2, backgroundColor: 'rgba(16,185,129,0.4)', border: '1px solid rgba(16,185,129,0.7)' }}></span>
            Positivo
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 'bold' }}>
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
        <WeekSidebar
          weekSummaries={weekSummaries}
          onSelectWeek={(w, idx) => {
            setWeekDetail({ ...w, index: idx + 1 })
            setWeekFilter({ symbol: '', strategy: '' })
            setWeekChartMode('hist')
          }}
        />
      </div>
      {detailEvent && (
        <DayDetailModal
          detailEvent={detailEvent}
          isCompact={isCompact}
          setIsCompact={setIsCompact}
          chartMode={chartMode}
          setChartMode={setChartMode}
          highlightStrategy={highlightStrategy}
          setHighlightStrategy={setHighlightStrategy}
          onClose={() => setDetailEvent(null)}
          onFilterByDate={onFilterByDate}
          onNavigateDay={handleNavigateDay}
        />
      )}
      {weekDetail && (
        <WeekDetailModal
          weekDetail={weekDetail}
          onClose={() => setWeekDetail(null)}
          weekFilter={weekFilter}
          setWeekFilter={setWeekFilter}
          weekChartMode={weekChartMode}
          setWeekChartMode={setWeekChartMode}
          weekStackMode={weekStackMode}
          setWeekStackMode={setWeekStackMode}
          isWeekCompact={isWeekCompact}
          setIsWeekCompact={setIsWeekCompact}
        />
      )}
    </section>
  )
}