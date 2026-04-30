import React, { useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import { useStore } from '../store/useStore'
import { selectFilteredTrades } from '../features/trades/selectors'

export default function Layout() {
  const { trades, filters, selectedStrategies } = useStore()
  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])
  const tradesCount = filteredTrades.length
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="container">
      <div className="layout">
        <Sidebar tradesCount={tradesCount} isOpen={sidebarOpen} onToggle={() => setSidebarOpen(prev => !prev)} />
        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  )
}