import { useMemo, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, dateFnsLocalizer } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay, getMonth, getYear } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { FiCalendar, FiTrendingUp, FiTrendingDown, FiChevronLeft, FiChevronRight } from 'react-icons/fi'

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
  const [weekStackMode, setWeekStackMode] = useState('none')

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
    const alpha = 0.4 + ratio * 0.45
    const bg = pnl >= 0 ? `rgba(16,185,129,${alpha})` : `rgba(239,68,68,${alpha})`
    return {
      style: {
        backgroundColor: bg,
        border: `1px solid ${pnl >= 0 ? 'rgba(16,185,129,0.95)' : 'rgba(239,68,68,0.95)'}`,
        color: '#f8fafc',
        borderRadius: 8,
        padding: '2px 6px',
        fontWeight: 'bold',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
      }
    }
  }

  const handleNavigateDay = (direction) => {
    if (!detailEvent) return
    const currentStart = detailEvent.start.getTime()
    const sortedEvents = [...events].sort((a, b) => a.start.getTime() - b.start.getTime())
    const idx = sortedEvents.findIndex(e => e.start.getTime() === currentStart)
    if (idx === -1) return

    const nextIdx = idx + direction
    if (nextIdx >= 0 && nextIdx < sortedEvents.length) {
      setDetailEvent(sortedEvents[nextIdx])
    }
  }

  const handlePrevMonth = () => {
    const newDate = new Date(date)
    newDate.setMonth(newDate.getMonth() - 1)
    setDate(newDate)
  }

  const handleNextMonth = () => {
    const newDate = new Date(date)
    newDate.setMonth(newDate.getMonth() + 1)
    setDate(newDate)
  }

  const handleToday = () => setDate(new Date())

  const wr = monthSummary.count > 0 ? ((monthSummary.wins / monthSummary.count) * 100).toFixed(0) : 0

  return (
    <motion.section
      className="glass-card trades-calendar"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <YearlyHeatmap trades={trades} />

      <div className="calendar-header">
        <div className="calendar-title">
          <FiCalendar className="title-icon" />
          <h2>Calendario de Operaciones</h2>
        </div>

        <div className="calendar-month-nav">
          <button className="nav-btn" onClick={handlePrevMonth} aria-label="Mes anterior">
            <FiChevronLeft />
          </button>
          <span className="current-month">{format(date, 'MMMM yyyy', { locale: esLocale })}</span>
          <button className="nav-btn" onClick={handleNextMonth} aria-label="Mes siguiente">
            <FiChevronRight />
          </button>
          <button className="today-btn" onClick={handleToday}>Hoy</button>
        </div>
      </div>

      <div className="month-summary-bar">
        <div className="summary-stat">
          <span className="stat-value">{monthSummary.count}</span>
          <span className="stat-label">Operaciones</span>
        </div>
        <div className="summary-stat">
          <span className="stat-value">{wr}%</span>
          <span className="stat-label">Win Rate</span>
        </div>
        <div className="summary-stat pnl">
          <span className={`stat-value ${monthSummary.pnl >= 0 ? 'positive' : 'negative'}`}>
            {monthSummary.pnl >= 0 ? '+' : ''}{fmtCurrency(monthSummary.pnl)}
          </span>
          <span className="stat-label">P&L Mensual</span>
        </div>
        <div className="legend">
          <span className="legend-item positive">
            <FiTrendingUp />
            Positivo
          </span>
          <span className="legend-item negative">
            <FiTrendingDown />
            Negativo
          </span>
        </div>
      </div>

      <div className="calendar-content">
        <div className="calendar-main">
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
    </motion.section>
  )
}
