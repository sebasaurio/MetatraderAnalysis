import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { FiGrid, FiBarChart2, FiList, FiChevronDown, FiCheckCircle, FiTarget, FiEdit, FiTrendingUp } from 'react-icons/fi'
import { FiShield } from 'react-icons/fi'

export default function Sidebar({ tradesCount = 0 }) {
  const location = useLocation()
  const isCharts = location.pathname.startsWith('/charts')
  const [openCharts, setOpenCharts] = useState(isCharts)

  useEffect(() => {
    setOpenCharts(isCharts)
  }, [isCharts])

  return (
    <aside className="sidebar">
      <div className="brand">Metatrader Analyzer</div>
      <nav className="nav">
        <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/dashboard">
          <span className="nav-icon"><FiGrid /></span>
          <span className="nav-label">Dashboard</span>
        </NavLink>
        <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/overview">
          <span className="nav-icon"><FiBarChart2 /></span>
          <span className="nav-label">Resumen</span>
        </NavLink>
        <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/expectancy">
          <span className="nav-icon"><FiTarget /></span>
          <span className="nav-label">Esperanza</span>
        </NavLink>
        <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/selection">
          <span className="nav-icon"><FiCheckCircle /></span>
          <span className="nav-label">Selección</span>
        </NavLink>
        <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/risk">
          <span className="nav-icon"><FiShield /></span>
          <span className="nav-label">Riesgo</span>
        </NavLink>
        <button
          className={`nav-item ${isCharts ? 'active' : ''}`}
          aria-expanded={openCharts}
          onClick={() => setOpenCharts(prev => !prev)}
        >
          <span className="nav-icon"><FiBarChart2 /></span>
          <span className="nav-label">Graficos</span>
          <span className="nav-caret"><FiChevronDown /></span>
        </button>
        {/* Submenú de gráficos (colapsable) */}
        {openCharts && (
          <div className="subnav" aria-label="Submenú de gráficos">
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/equity">Equity</NavLink>
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/underwater">Drawdown</NavLink>
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/monthly">Mensual</NavLink>
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/histogram">Histograma</NavLink>
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/duration">Duración vs Retorno</NavLink>
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/weekhour">Día y Hora</NavLink>
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/dispersion">Dispersion</NavLink>
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/correlation">Correlación</NavLink>
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/rolling">Métricas Rodantes</NavLink>
            <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/charts/benchmark">Benchmark</NavLink>
          </div>
        )}
        <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/trades">
          <span className="nav-icon"><FiList /></span>
          <span className="nav-label">Trades</span>
          <span className="badge" aria-label="Número de trades">{tradesCount}</span>
        </NavLink>
        <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/mae-mfe">
          <span className="nav-icon"><FiTrendingUp /></span>
          <span className="nav-label">MAE/MFE</span>
        </NavLink>
        <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/cleaner">
          <span className="nav-icon"><FiEdit /></span>
          <span className="nav-label">Editor CSV</span>
        </NavLink>
      </nav>
      <div className="sidebar-footer">
        <span className="muted">v1.0</span>
      </div>
    </aside>
  )
}