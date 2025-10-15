import {
  format,
  startOfWeek,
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

export function buildDailyEvents(trades = []) {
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
  return Array.from(byDay.values()).map(({ count, pnl, date, breakdown, items }) => ({
    // Incluir count y pnl en el ID para forzar re-render si cambian con filtros
    id: `daily-${format(date, 'yyyy-MM-dd')}-${count}-${Number(pnl || 0).toFixed(2)}`,
    title: `${count} trades • ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}`,
    start: startOfDay(date),
    end: endOfDay(date),
    allDay: true,
    resource: { count, pnl, date, breakdown: Array.from(breakdown.values()), items },
  }))
}

export const fmtCurrency = (val) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(val || 0))

function chooseBins(n) {
  const nn = Math.max(1, Number(n || 0))
  const sturges = Math.ceil(Math.log2(nn)) + 1
  return Math.max(5, Math.min(20, sturges))
}

export function buildDayHistogram(items = [], bins) {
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

export function buildSparklineData(items = []) {
  const arr = items
    .map(t => ({ time: (t.closeTime || t.openTime), pnl: Number(t.netProfit || 0) }))
    .filter(v => v.time)
    .map(v => ({ time: v.time instanceof Date ? v.time : new Date(v.time), pnl: v.pnl }))
    .filter(v => v.time && Number.isFinite(v.pnl))
    .sort((a, b) => a.time - b.time)
  return arr.map((v, i) => ({ idx: i + 1, time: v.time, pnl: v.pnl }))
}

export function buildWeekDailyPnl(items = []) {
  const by = new Map()
  for (const t of items) {
    const d = (t.closeTime || t.openTime)
    if (!d) continue
    const date = d instanceof Date ? d : new Date(d)
    const key = format(date, 'yyyy-MM-dd')
    const obj = by.get(key) || { date, pnl: 0, count: 0, wins: 0 }
    const pnl = Number(t.netProfit || 0)
    obj.pnl += pnl
    obj.count += 1
    if (pnl > 0) obj.wins += 1
    by.set(key, obj)
  }
  return Array.from(by.values()).sort((a, b) => a.date - b.date).map(o => ({
    date: o.date,
    label: format(o.date, 'dd/MM', { locale: esLocale }),
    pnl: o.pnl,
    count: o.count,
    wr: o.count ? (o.wins / o.count) : 0,
  }))
}

export function buildWeekDailyStack(items = [], mode = 'symbol') {
  const by = new Map()
  const cats = new Set()
  for (const t of items) {
    const d = (t.closeTime || t.openTime)
    if (!d) continue
    const date = d instanceof Date ? d : new Date(d)
    const key = format(date, 'yyyy-MM-dd')
    const cat = mode === 'strategy' ? (t.strategy || 'Sin estrategia') : (t.symbol || '—')
    cats.add(cat)
    const obj = by.get(key) || { date, label: format(date, 'dd/MM', { locale: esLocale }), count: 0 }
    obj[cat] = (obj[cat] || 0) + Number(t.netProfit || 0)
    obj.count += 1
    by.set(key, obj)
  }
  const categories = Array.from(cats.values()).sort()
  const data = Array.from(by.values()).sort((a, b) => a.date - b.date)
  return { data, categories }
}

export function buildWeekSummaries(events, date) {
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