import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './routes/Layout'
import Dashboard from './pages/Dashboard'
import ChartRoute from './routes/ChartRoute'
import Trades from './pages/Trades'
import Selection from './pages/Selection'
import RiskManagement from './pages/RiskManagement'
import DataCleaner from './pages/DataCleaner'
import ExpectancyAnalysis from './pages/ExpectancyAnalysis'
import MaeMfeAnalysis from './pages/MaeMfeAnalysis'
import Portfolio from './pages/Portfolio'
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
          <Route path="/expectancy" element={<ExpectancyAnalysis />} />
          <Route path="/selection" element={<Selection />} />
          <Route path="/charts/:section" element={<ChartRoute />} />
          <Route path="/trades" element={<Trades />} />
          <Route path="/risk" element={<RiskManagement />} />
          <Route path="/mae-mfe" element={<MaeMfeAnalysis />} />
          <Route path="/cleaner" element={<DataCleaner />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </>
  )
}

export default App