import React, { useMemo } from 'react'
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { COLORS } from '../../shared/constants/colors'
import { DASHES } from '../../shared/constants/dashes'

function sortTrades(trades) {
  return [...trades].sort((a, b) => {
    const ta = (a.closeTime || a.openTime || 0).getTime?.() || 0
    const tb = (b.closeTime || b.openTime || 0).getTime?.() || 0
    return ta - tb
  })
}

function buildRolling(trades, selectedStrategies, windowSize = 20) {
  // Si no hay estrategias seleccionadas, evitar cálculos y retornar vacío
  if (!selectedStrategies || selectedStrategies.length === 0) {
    return { winRate: [], expectancy: [] }
  }
  const set = new Set(selectedStrategies)
  const by = new Map()
  for (const s of selectedStrategies) by.set(s, [])
  const ordered = sortTrades(trades)
  const buf = new Map()
  for (const s of selectedStrategies) buf.set(s, [])
  for (const t of ordered) {
    if (set.size && !set.has(t.strategy)) continue
    const k = t.strategy
    const arr = buf.get(k)
    if (!arr) continue
    arr.push(t)
    if (arr.length > windowSize) arr.shift()
    const wins = arr.filter(x => (x.netProfit || 0) > 0).length
    const sum = arr.reduce((acc, x) => acc + (x.netProfit || 0), 0)
    const wr = arr.length ? wins / arr.length : 0
    const exp = arr.length ? sum / arr.length : 0
    const point = { time: (t.closeTime || t.openTime)?.toLocaleString?.() || '', winRate: wr * 100, expectancy: exp }
    const seriesArr = by.get(k)
    if (!seriesArr) continue
    seriesArr.push(point)
  }
  // Fusionar por tiempo para gráfica multi-estrategia por métrica
  function mergeByKey(key) {
    const timeMap = new Map()
    for (const [s, arr] of by.entries()) {
      for (const p of arr) {
        const row = timeMap.get(p.time) || { time: p.time }
        row[s] = p[key]
        timeMap.set(p.time, row)
      }
    }
    return Array.from(timeMap.values())
  }
  return { winRate: mergeByKey('winRate'), expectancy: mergeByKey('expectancy') }
}

// colores y patrones compartidos

export default function RollingMetrics({ trades, selectedStrategies }) {
  const { winRate, expectancy } = useMemo(() => buildRolling(trades, selectedStrategies), [trades, selectedStrategies])
  return (
    <section className="panel">
      <h2>Métricas Rodantes</h2>
      <div style={{ width: '100%', height: '80vh' }}>
        <ResponsiveContainer>
          <LineChart data={winRate} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} unit="%" />
            <Tooltip />
            <Legend />
            {selectedStrategies.map((s, idx) => (
              <Line key={s} type="monotone" dataKey={s} name={`${s} WR%`} stroke={COLORS[idx % COLORS.length]} strokeWidth={2} strokeDasharray={DASHES[idx % DASHES.length]} dot={false} isAnimationActive={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div style={{ width: '100%', height: '80vh', marginTop: 12 }}>
        <ResponsiveContainer>
          <LineChart data={expectancy} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {selectedStrategies.map((s, idx) => (
              <Line key={s} type="monotone" dataKey={s} name={`${s} Expectancy`} stroke={COLORS[idx % COLORS.length]} strokeWidth={2} strokeDasharray={DASHES[idx % DASHES.length]} dot={false} isAnimationActive={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}