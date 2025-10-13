import React, { useMemo } from 'react'
import { useStore } from '../store/useStore'
import Card from '../components/ui/Card'
import MonthlyTradesCalendar from '../components/MonthlyTradesCalendar'
import TradesTable from '../components/TradesTable'

export default function Trades() {
  const { trades, headers, rawByTicket, filters, selectedStrategies } = useStore()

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

  const filteredTrades = useMemo(() => {
    if (!selectedStrategies.length) return filteredByInputs
    const set = new Set(selectedStrategies)
    return filteredByInputs.filter(t => set.has(t.strategy))
  }, [filteredByInputs, selectedStrategies])

  return (
    <>
      <header className="header">
        <h1>Trades</h1>
      </header>
      <div className="charts-rows">
        <Card title="Calendario mensual">
          <MonthlyTradesCalendar trades={filteredTrades} />
        </Card>
        <Card title="Trades">
          <div className="table-wrap">
            <TradesTable trades={filteredTrades} headers={headers} rawByTicket={rawByTicket} />
          </div>
        </Card>
      </div>
    </>
  )
}