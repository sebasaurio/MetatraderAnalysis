import React, { useMemo } from 'react'
import { useStore } from '../store/useStore'
import Card from '../components/ui/Card'
import MonthlyTradesCalendar from '../components/MonthlyTradesCalendar'
import TradesTable from '../components/TradesTable'
import { selectFilteredTrades } from '../features/trades/selectors'

export default function Trades() {
  const { trades, headers, rawByTicket, filters, selectedStrategies } = useStore()

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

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