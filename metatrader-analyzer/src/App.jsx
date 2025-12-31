import React, { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './routes/Layout'
import Dashboard from './pages/Dashboard'
import OverviewPage from './pages/OverviewPage'
import ChartRoute from './routes/ChartRoute'
import Trades from './pages/Trades'
import Selection from './pages/Selection'
import RiskManagement from './pages/RiskManagement'
import DataCleaner from './pages/DataCleaner'
import ExpectancyAnalysis from './pages/ExpectancyAnalysis'
import MaeMfeAnalysis from './pages/MaeMfeAnalysis'
import { Toaster } from './components/ui/toaster'
import { useAuthStore } from './store/useAuthStore'
import './index.css'
import './App.css'

function App() {
  const initAuth = useAuthStore(state => state.initAuth)

  useEffect(() => {
    const unsub = initAuth()
    return () => unsub()
  }, [initAuth])

  return (
    <>
      <Toaster />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/expectancy" element={<ExpectancyAnalysis />} />
          <Route path="/selection" element={<Selection />} />
          <Route path="/charts/:section" element={<ChartRoute />} />
          <Route path="/trades" element={<Trades />} />
          <Route path="/risk" element={<RiskManagement />} />
          <Route path="/mae-mfe" element={<MaeMfeAnalysis />} />
          <Route path="/cleaner" element={<DataCleaner />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </>
  )
}

export default App