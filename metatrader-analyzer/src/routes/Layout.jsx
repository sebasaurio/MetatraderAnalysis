import React, { useMemo } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import { useStore } from '../store/useStore'
import { selectFilteredTrades } from '../features/trades/selectors'

export default function Layout() {
  const { trades, filters, selectedStrategies } = useStore()
  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])
  const tradesCount = filteredTrades.length
  return (
    <div className="container">
      <div className="layout">
        <Sidebar tradesCount={tradesCount} />
        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  )
}