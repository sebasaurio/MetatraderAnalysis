import React, { useMemo } from 'react'
import { Calendar, dateFnsLocalizer } from 'react-big-calendar'
import {
  format,
  parse,
  startOfWeek,
  getDay,
} from 'date-fns'
import esLocale from 'date-fns/locale/es'
import 'react-big-calendar/lib/css/react-big-calendar.css'

const locales = { es: esLocale }
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales,
})

function toEvents(trades = []) {
  return trades.map(t => {
    const start = t.openTime instanceof Date ? t.openTime : new Date(t.openTime)
    const endBase = t.closeTime || t.openTime
    const end = endBase instanceof Date ? endBase : new Date(endBase)
    const safeEnd = end && end.getTime ? end : new Date(start.getTime() + 60 * 60 * 1000)
    const title = `${t.symbol || ''} · ${t.strategy || ''} · ${Number(t.netProfit || 0).toFixed(2)}`
    return {
      id: t.ticket || `${t.symbol}-${start?.toISOString?.()}`,
      title,
      start,
      end: safeEnd,
      resource: t,
    }
  })
}

export default function WeeklyTradesCalendar({ trades = [] }) {
  const events = useMemo(() => toEvents(trades), [trades])

  const eventPropGetter = (event) => {
    const pnl = Number(event?.resource?.netProfit || 0)
    const bg = pnl >= 0 ? '#10b981' : '#ef4444'
    return {
      style: {
        backgroundColor: bg,
        border: 'none',
        color: '#fff',
      }
    }
  }

  return (
    <section className="panel">
      <h2>Calendario semanal de Trades</h2>
      <div style={{ width: '100%', height: '80vh' }}>
        <Calendar
          localizer={localizer}
          events={events}
          defaultView="week"
          views={['week', 'day']}
          step={30}
          timeslots={2}
          popup
        />
      </div>
    </section>
  )
}