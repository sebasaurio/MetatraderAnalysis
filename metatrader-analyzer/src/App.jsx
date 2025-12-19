import React from 'react'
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
import { Toaster } from './components/ui/toaster'
import './index.css'
import './App.css'

function App() {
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
          <Route path="/cleaner" element={<DataCleaner />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </>
  )
}

export default App