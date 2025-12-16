export function selectFilteredTrades(trades = [], filters = {}, selectedStrategies = []) {
  const startRaw = filters.start ? new Date(filters.start) : null
  const endRaw = filters.end ? new Date(filters.end) : null
  const start = startRaw ? new Date(startRaw.getFullYear(), startRaw.getMonth(), startRaw.getDate(), 0, 0, 0, 0) : null
  const end = endRaw ? new Date(endRaw.getFullYear(), endRaw.getMonth(), endRaw.getDate(), 23, 59, 59, 999) : null
  const comment = (filters.comment || '').toLowerCase()
  const operationType = filters.operationType || 'all'
  
  const daysOfWeek = Array.isArray(filters.daysOfWeek) ? filters.daysOfWeek : []
  const hoursOfDay = Array.isArray(filters.hoursOfDay) ? filters.hoursOfDay : []
  const minDur = (filters.minDuration !== '' && filters.minDuration !== null) ? Number(filters.minDuration) : null
  const maxDur = (filters.maxDuration !== '' && filters.maxDuration !== null) ? Number(filters.maxDuration) : null

  const byInputs = trades.filter(t => {
    // Priorizar la fecha de cierre para filtros por rango temporal
    const time = t.closeTime || t.openTime
    const inStart = start ? (time && time >= start) : true
    const inEnd = end ? (time && time <= end) : true
    const symbolOk = filters.symbol ? String(t.symbol || '').trim() === String(filters.symbol || '').trim() : true
    const commentOk = comment
      ? String(t.comment || '').replace(/\[[^\]]*\]/g, '').toLowerCase().includes(comment) || String(t.strategy || '').toLowerCase().includes(comment)
      : true
    const typeOk = operationType === 'all' ? true : 
                  operationType === 'buy' ? (t.operationType === 'buy' || t.type === 'buy' || t.type === 0 || String(t.side || '').toLowerCase() === 'buy') : 
                  operationType === 'sell' ? (t.operationType === 'sell' || t.type === 'sell' || t.type === 1 || String(t.side || '').toLowerCase() === 'sell') : 
                  true
    
    // Day of Week (0-6)
    let dayOk = true
    if (daysOfWeek.length > 0 && time) {
        // Usamos openTime para decisión de entrada, o closeTime? 
        // Normalmente se filtra por cuándo ocurrió el trade. Usamos 'time' que es closeTime prioritario en la app
        // Pero para análisis de "Estrategia", a veces interesa el OpenTime. 
        // Mantengamos coherencia con 'time' definido arriba (close || open).
        dayOk = daysOfWeek.includes(time.getDay())
    }

    // Hour of Day (0-23)
    let hourOk = true
    if (hoursOfDay.length > 0 && time) {
        hourOk = hoursOfDay.includes(time.getHours())
    }

    // Duration (Minutes)
    let durOk = true
    if (minDur !== null || maxDur !== null) {
        const durMins = (t.durationHours || 0) * 60
        if (minDur !== null && durMins < minDur) durOk = false
        if (maxDur !== null && durMins > maxDur) durOk = false
    }

    return inStart && inEnd && symbolOk && commentOk && typeOk && dayOk && hourOk && durOk
  })

  if (!selectedStrategies || !selectedStrategies.length) return byInputs
  const set = new Set(selectedStrategies)
  return byInputs.filter(t => set.has(t.strategy))
}

export function applyWeights(trades = [], weights = {}) {
  if (!weights || Object.keys(weights).length === 0) return trades
  return trades.map(t => {
    const w = weights[t.strategy]
    if (w === undefined || w === 1) return t
    return {
      ...t,
      netProfit: (t.netProfit || 0) * w,
      profit: (t.profit || 0) * w,
      swap: (t.swap || 0) * w,
      commission: (t.commission || 0) * w,
      lots: (t.lots || 0) * w,
    }
  })
}
