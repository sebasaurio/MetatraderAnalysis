import React, { useMemo } from 'react'
import { useStore } from '../store/useStore'
import Overview from '../components/Overview'
import { selectFilteredTrades } from '../features/trades/selectors'
import FilterBar from '../components/FilterBar'

export default function OverviewPage() {
  const { trades, filters } = useStore()

  const filteredByInputs = useMemo(() => selectFilteredTrades(trades, filters), [trades, filters])

  return (
    <>
      <header className="header">
        <h1>Resumen</h1>
        <FilterBar />
      </header>
      <Overview trades={filteredByInputs} />
    </>
  )
}