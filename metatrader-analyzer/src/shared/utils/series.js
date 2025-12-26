// Helper to safely convert to Date
const toDate = (v) => {
  if (!v) return null
  if (v instanceof Date) return v
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

// Helper to get time in ms
const getTime = (v) => {
  const d = toDate(v)
  return d ? d.getTime() : 0
}

// Helper to format date
const formatDate = (v) => {
  const d = toDate(v)
  return d ? d.toLocaleString() : ''
}

export function buildEquitySeries(list = []) {
  const ordered = list.slice().sort((a, b) => getTime(a.closeTime || a.openTime) - getTime(b.closeTime || b.openTime))
  let cum = 0
  return ordered.map((t, index) => {
    cum += Number(t.netProfit || 0)
    const time = formatDate(t.closeTime || t.openTime)
    return { 
      trade: index + 1,
      time, 
      equity: cum,
      balance: cum,
      profit: Number(t.netProfit || 0)
    }
  })
}

export function buildUnderwater(list = []) {
  const ordered = list.slice().sort((a, b) => getTime(a.closeTime || a.openTime) - getTime(b.closeTime || b.openTime))
  let cum = 0
  let peak = -Infinity
  return ordered.map((t, index) => {
    cum += Number(t.netProfit || 0)
    if (cum > peak) peak = cum
    const dd = peak - cum // Absolute Drawdown
    // To be safer with 0 balance starts, we often use relative % if balance is known.
    // For now, let's stick to Absolute Drawdown if we don't know starting balance, 
    // OR we can just return the negative value.
    // Let's return the absolute negative value (distance from peak).
    const time = formatDate(t.closeTime || t.openTime)
    return { 
      trade: index + 1,
      time, 
      drawdown: -dd,
      balance: cum
    }
  })
}

export function computeMaxDrawdown(series = []) {
  let peak = -Infinity
  let maxDD = 0
  for (const p of series) {
    peak = Math.max(peak, p.equity)
    const dd = peak - p.equity
    if (dd > maxDD) maxDD = dd
  }
  return maxDD
}

export function buildDailyPnl(list = []) {
  const byDay = new Map()
  for (const t of list) {
    const d = toDate(t.closeTime || t.openTime)
    const day = d ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` : 'Unknown'
    byDay.set(day, (byDay.get(day) || 0) + Number(t.netProfit || 0))
  }
  return Array.from(byDay.entries()).sort((a,b)=>a[0]>b[0]?1:-1).map(([day, pnl]) => ({ day, pnl }))
}

export function buildEquitySeriesByStrategy(trades = [], selectedStrategies = []) {
  const by = new Map()
  for (const s of selectedStrategies) by.set(s, [])
  const ordered = trades.slice().sort((a, b) => {
    const ta = getTime(a.closeTime || a.openTime)
    const tb = getTime(b.closeTime || b.openTime)
    return ta - tb
  })
  const cum = new Map()
  for (const t of ordered) {
    const k = t.strategy
    if (!by.has(k)) continue
    const prev = cum.get(k) || 0
    const next = prev + (t.netProfit || 0)
    cum.set(k, next)
    const time = formatDate(t.closeTime || t.openTime)
    by.get(k).push({ time, [k]: next })
  }
  const timeMap = new Map()
  for (const [k, arr] of by.entries()) {
    for (const p of arr) {
      const existing = timeMap.get(p.time) || { time: p.time }
      existing[k] = p[k]
      timeMap.set(p.time, existing)
    }
  }
  return Array.from(timeMap.values())
}

export function buildUnderwaterByStrategy(trades = [], selectedStrategies = []) {
  const by = new Map()
  for (const s of selectedStrategies) by.set(s, [])
  const ordered = trades.slice().sort((a, b) => {
    const ta = getTime(a.closeTime || a.openTime)
    const tb = getTime(b.closeTime || b.openTime)
    return ta - tb
  })
  const cum = new Map()
  const maxHigh = new Map()
  for (const t of ordered) {
    const k = t.strategy
    if (!by.has(k)) continue
    const prev = cum.get(k) || 0
    const next = prev + (t.netProfit || 0)
    cum.set(k, next)
    const prevMax = maxHigh.get(k) || 0
    const nextMax = Math.max(prevMax, next)
    maxHigh.set(k, nextMax)
    const dd = nextMax > 0 ? ((next - nextMax) / nextMax) * 100 : 0
    const time = formatDate(t.closeTime || t.openTime)
    by.get(k).push({ time, [k]: dd })
  }
  const timeMap = new Map()
  for (const [k, arr] of by.entries()) {
    for (const p of arr) {
      const existing = timeMap.get(p.time) || { time: p.time }
      existing[k] = p[k]
      timeMap.set(p.time, existing)
    }
  }
  return Array.from(timeMap.values())
}
