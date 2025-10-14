import React, { useMemo } from 'react'
import { useStore } from '../store/useStore'
import Card from '../components/ui/Card'
import MonthlyTradesCalendar from '../components/MonthlyTradesCalendar'
import TradesTable from '../components/TradesTable'
import { selectFilteredTrades } from '../features/trades/selectors'
import FilterBar from '../components/FilterBar'

export default function Trades() {
  const { trades, headers, rawByTicket, filters, setFilters, selectedStrategies } = useStore()

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  // Símbolos, estrategias y presets ahora los maneja FilterBar

  return (
    <>
      <header className="header">
        <h1>Trades</h1>
        <FilterBar />
      </header>
      <div className="charts-rows">
          <MonthlyTradesCalendar
            trades={filteredTrades}
            onFilterByDate={(ds) => setFilters({ ...filters, start: ds, end: ds })}
          />
          <div className="table-wrap">
            <TradesTable trades={filteredTrades} headers={headers} rawByTicket={rawByTicket} />
          </div>
      </div>
    </>
  )
}