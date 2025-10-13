import React, { useMemo } from 'react'
import { useStore } from '../store/useStore'
import Overview from '../components/Overview'

export default function OverviewPage() {
  const { trades, filters } = useStore()

  const filteredByInputs = useMemo(() => {
    const startRaw = filters.start ? new Date(filters.start) : null
    const endRaw = filters.end ? new Date(filters.end) : null
    const start = startRaw ? new Date(startRaw.getFullYear(), startRaw.getMonth(), startRaw.getDate(), 0, 0, 0, 0) : null
    const end = endRaw ? new Date(endRaw.getFullYear(), endRaw.getMonth(), endRaw.getDate(), 23, 59, 59, 999) : null
    return trades.filter(t => {
      const time = t.openTime || t.closeTime
      const inStart = start ? (time && time >= start) : true
      const inEnd = end ? (time && time <= end) : true
      const symbolOk = filters.symbol ? t.symbol === filters.symbol : true
      const commentOk = filters.comment ? String(t.comment).includes(filters.comment) || String(t.strategy).includes(filters.comment) : true
      return inStart && inEnd && symbolOk && commentOk
    })
  }, [trades, filters])

  return (
    <>
      <header className="header">
        <h1>Resumen</h1>
      </header>
      <Overview trades={filteredByInputs} />
    </>
  )
}