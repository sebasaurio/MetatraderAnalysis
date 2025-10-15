import React, { useMemo, useState } from 'react'
import TooltipIcon from './ui/TooltipIcon'

function toDateKey(d) {
  if (!d) return 'Unknown'
  const date = d instanceof Date ? d : new Date(d)
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
}

function toWeekKey(d) {
  if (!d) return 'Unknown'
  const date = d instanceof Date ? d : new Date(d)
  const onejan = new Date(date.getFullYear(), 0, 1)
  const millis = (date - onejan + (onejan.getTimezoneOffset() - date.getTimezoneOffset())*60000)
  const week = Math.floor(millis / (7 * 24 * 3600000)) + 1
  return `${date.getFullYear()}-W${String(week).padStart(2,'0')}`
}

export default function LiveOpsSimulator({ trades = [], selectedStrategies = [] }) {
  const [dailyLimit, setDailyLimit] = useState(200)
  const [weeklyLimit, setWeeklyLimit] = useState(800)
  const [lossStreak, setLossStreak] = useState(3)
  const [pauseTrades, setPauseTrades] = useState(5)
  const [applyGlobal, setApplyGlobal] = useState(true) // true: global por todas estrategias; false: por estrategia
  const [sustainedThreshold, setSustainedThreshold] = useState(3)

  const ordered = useMemo(() => trades.slice().sort((a,b)=>{
    const ta = (a.closeTime || a.openTime || 0).getTime?.() || 0
    const tb = (b.closeTime || b.openTime || 0).getTime?.() || 0
    return ta - tb
  }), [trades])

  const originalPnL = useMemo(() => ordered.reduce((acc,t)=>acc + Number(t.netProfit || 0), 0), [ordered])

  const dailySim = useMemo(() => {
    let simPnL = 0
    let triggers = 0
    let lastKey = ''
    let cumDay = 0
    let stopped = false
    let dayTriggered = false
    let currConsec = 0
    let maxConsec = 0
    for (const t of ordered) {
      const key = toDateKey(t.closeTime || t.openTime)
      if (key !== lastKey) {
        // finaliza día anterior
        if (lastKey !== '') {
          if (dayTriggered) currConsec += 1
          else currConsec = 0
          if (currConsec > maxConsec) maxConsec = currConsec
        }
        lastKey = key
        cumDay = 0
        stopped = false
        dayTriggered = false
      }
      const pnl = Number(t.netProfit || 0)
      if (!stopped) {
        const next = cumDay + pnl
        if (next <= -Math.abs(dailyLimit)) {
          triggers += 1
          stopped = true
          dayTriggered = true
          cumDay = next
          continue
        } else {
          cumDay = next
          simPnL += pnl
        }
      }
    }
    // finaliza último día
    if (lastKey !== '') {
      if (dayTriggered) currConsec += 1
      else currConsec = 0
      if (currConsec > maxConsec) maxConsec = currConsec
    }
    return { simPnL, triggers, maxConsec }
  }, [ordered, dailyLimit])

  const weeklySim = useMemo(() => {
    let simPnL = 0
    let triggers = 0
    let lastKey = ''
    let cumWeek = 0
    let stopped = false
    let weekTriggered = false
    let currConsec = 0
    let maxConsec = 0
    for (const t of ordered) {
      const key = toWeekKey(t.closeTime || t.openTime)
      if (key !== lastKey) {
        if (lastKey !== '') {
          if (weekTriggered) currConsec += 1
          else currConsec = 0
          if (currConsec > maxConsec) maxConsec = currConsec
        }
        lastKey = key
        cumWeek = 0
        stopped = false
        weekTriggered = false
      }
      const pnl = Number(t.netProfit || 0)
      if (!stopped) {
        const next = cumWeek + pnl
        if (next <= -Math.abs(weeklyLimit)) {
          triggers += 1
          stopped = true
          weekTriggered = true
          cumWeek = next
          continue
        } else {
          cumWeek = next
          simPnL += pnl
        }
      }
    }
    if (lastKey !== '') {
      if (weekTriggered) currConsec += 1
      else currConsec = 0
      if (currConsec > maxConsec) maxConsec = currConsec
    }
    return { simPnL, triggers, maxConsec }
  }, [ordered, weeklyLimit])

  const streakSim = useMemo(() => {
    let simPnL = 0
    let triggers = 0
    const pausedLeft = new Map() // estrategia -> trades restantes en pausa
    const lossStreaks = new Map()
    const selectedSet = new Set(selectedStrategies || [])
    for (const t of ordered) {
      const strat = t.strategy || 'Unknown'
      if (selectedSet.size && !selectedSet.has(strat)) continue
      const currPaused = pausedLeft.get(applyGlobal ? 'GLOBAL' : strat) || 0
      if (currPaused > 0) {
        pausedLeft.set(applyGlobal ? 'GLOBAL' : strat, currPaused - 1)
        continue
      }
      const pnl = Number(t.netProfit || 0)
      const prevStreak = lossStreaks.get(applyGlobal ? 'GLOBAL' : strat) || 0
      const nextStreak = (pnl < 0) ? prevStreak + 1 : 0
      lossStreaks.set(applyGlobal ? 'GLOBAL' : strat, nextStreak)
      if (nextStreak >= Math.max(1, lossStreak)) {
        triggers += 1
        pausedLeft.set(applyGlobal ? 'GLOBAL' : strat, Math.max(0, pauseTrades))
        // no sumamos este trade (se asume que el trigger se activa al cierre del trade)
        continue
      }
      simPnL += pnl
    }
    return { simPnL, triggers }
  }, [ordered, selectedStrategies, lossStreak, pauseTrades, applyGlobal])

  return (
    <section className="panel">
      <h2>Simulación Operativa (no backtest)</h2>
      <div className="actions" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <label>Daily DD límite <input type="number" value={dailyLimit} onChange={(e)=>setDailyLimit(Number(e.target.value))} style={{ width: 100 }} /></label>
        <label>Weekly DD límite <input type="number" value={weeklyLimit} onChange={(e)=>setWeeklyLimit(Number(e.target.value))} style={{ width: 100 }} /></label>
        <label>Racha pérdidas <input type="number" value={lossStreak} onChange={(e)=>setLossStreak(Number(e.target.value))} style={{ width: 60 }} /></label>
        <label>Pausar trades <input type="number" value={pauseTrades} onChange={(e)=>setPauseTrades(Number(e.target.value))} style={{ width: 60 }} /></label>
        <label><input type="checkbox" checked={applyGlobal} onChange={(e)=>setApplyGlobal(e.target.checked)} /> Aplicar global (todas las estrategias)</label>
        <label>Sostenidos umbral <input type="number" value={sustainedThreshold} onChange={(e)=>setSustainedThreshold(Number(e.target.value))} style={{ width: 60 }} /></label>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Escenario</th>
              <th>PNL original</th>
              <th>PNL simulado</th>
              <th>Triggers</th>
              <th>Sostenidos máx.</th>
              <th>Δ PNL</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Daily stop</td>
              <td>{originalPnL.toFixed(2)}</td>
              <td>{dailySim.simPnL.toFixed(2)}</td>
              <td>{dailySim.triggers}</td>
              <td>
                {dailySim.maxConsec}
                {dailySim.maxConsec >= sustainedThreshold && (
                  <span className="tag tag-critical" style={{ marginLeft: 6 }}>alerta</span>
                )}
                <TooltipIcon text="Máximo de días consecutivos con stop diario por DD." />
              </td>
              <td className={(dailySim.simPnL - originalPnL) >= 0 ? 'pos':'neg'}>{(dailySim.simPnL - originalPnL).toFixed(2)}</td>
            </tr>
            <tr>
              <td>Weekly stop</td>
              <td>{originalPnL.toFixed(2)}</td>
              <td>{weeklySim.simPnL.toFixed(2)}</td>
              <td>{weeklySim.triggers}</td>
              <td>
                {weeklySim.maxConsec}
                {weeklySim.maxConsec >= sustainedThreshold && (
                  <span className="tag tag-warning" style={{ marginLeft: 6 }}>alerta</span>
                )}
                <TooltipIcon text="Máximo de semanas consecutivas con stop semanal por DD." />
              </td>
              <td className={(weeklySim.simPnL - originalPnL) >= 0 ? 'pos':'neg'}>{(weeklySim.simPnL - originalPnL).toFixed(2)}</td>
            </tr>
            <tr>
              <td>Pausa por racha pérdidas</td>
              <td>{originalPnL.toFixed(2)}</td>
              <td>{streakSim.simPnL.toFixed(2)}</td>
              <td>{streakSim.triggers}</td>
              <td>-</td>
              <td className={(streakSim.simPnL - originalPnL) >= 0 ? 'pos':'neg'}>{(streakSim.simPnL - originalPnL).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="hint">Esto aplica sobre los trades ejecutados; no re-optimiza ni cambia la estrategia, sólo estima el impacto de stops y pausas operativas.</p>
    </section>
  )
}