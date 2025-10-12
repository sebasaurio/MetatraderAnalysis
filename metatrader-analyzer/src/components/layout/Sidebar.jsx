import { useEffect, useState } from 'react'
import { FiGrid, FiBarChart2, FiList, FiChevronDown } from 'react-icons/fi'

export default function Sidebar({ activeId, onNavigate, tradesCount = 0 }) {
  // Estado activo: 'Graficos' cuando cualquier sección de gráficos está visible
  const isCharts = activeId !== 'top' && activeId !== 'chart-trades'
  const [openCharts, setOpenCharts] = useState(isCharts)

  // Mantener el submenú abierto cuando se está en alguna sección de gráficos
  useEffect(() => {
    setOpenCharts(isCharts)
  }, [isCharts])

  return (
    <aside className="sidebar">
      <div className="brand">Metatrader Analyzer</div>
      <nav className="nav">
        <a
          className={`nav-item ${activeId === 'top' ? 'active' : ''}`}
          href="#top"
          onClick={(e) => { e.preventDefault(); onNavigate?.('top') }}
        >
          <span className="nav-icon"><FiGrid /></span>
          <span className="nav-label">Dashboard</span>
        </a>
        <a
          className={`nav-item ${activeId === 'overview' ? 'active' : ''}`}
          href="#overview"
          onClick={(e) => { e.preventDefault(); onNavigate?.('overview') }}
        >
          <span className="nav-icon"><FiBarChart2 /></span>
          <span className="nav-label">Resumen</span>
        </a>
        <a
          className={`nav-item ${isCharts ? 'active' : ''}`}
          href="#chart-equity"
          aria-expanded={openCharts}
          onClick={(e) => {
            e.preventDefault()
            setOpenCharts(prev => {
              const next = !prev
              if (next) onNavigate?.('chart-equity')
              return next
            })
          }}
        >
          <span className="nav-icon"><FiBarChart2 /></span>
          <span className="nav-label">Graficos</span>
          <span className="nav-caret"><FiChevronDown /></span>
        </a>
        {/* Submenú de gráficos (colapsable) */}
        {openCharts && (
          <div className="subnav" aria-label="Submenú de gráficos">
            <a className={`nav-item ${activeId === 'chart-equity' ? 'active' : ''}`} href="#chart-equity" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-equity')}}>Equity</a>
            <a className={`nav-item ${activeId === 'chart-underwater' ? 'active' : ''}`} href="#chart-underwater" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-underwater')}}>Drawdown</a>
            <a className={`nav-item ${activeId === 'chart-monthly' ? 'active' : ''}`} href="#chart-monthly" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-monthly')}}>Mensual</a>
            <a className={`nav-item ${activeId === 'chart-histogram' ? 'active' : ''}`} href="#chart-histogram" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-histogram')}}>Histograma</a>
            <a className={`nav-item ${activeId === 'chart-duration-return' ? 'active' : ''}`} href="#chart-duration-return" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-duration-return')}}>Duración vs Retorno</a>
            <a className={`nav-item ${activeId === 'chart-weekhour' ? 'active' : ''}`} href="#chart-weekhour" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-weekhour')}}>Día y Hora</a>
            <a className={`nav-item ${activeId === 'chart-dispersion' ? 'active' : ''}`} href="#chart-dispersion" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-dispersion')}}>Dispersion</a>
            <a className={`nav-item ${activeId === 'chart-correlation' ? 'active' : ''}`} href="#chart-correlation" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-correlation')}}>Correlación</a>
            <a className={`nav-item ${activeId === 'chart-rolling' ? 'active' : ''}`} href="#chart-rolling" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-rolling')}}>Métricas Rodantes</a>
          </div>
        )}
        <a
          className={`nav-item ${activeId === 'chart-trades' ? 'active' : ''}`}
          href="#chart-trades"
          onClick={(e) => { e.preventDefault(); onNavigate?.('chart-trades') }}
        >
          <span className="nav-icon"><FiList /></span>
          <span className="nav-label">Trades</span>
          <span className="badge" aria-label="Número de trades">{tradesCount}</span>
        </a>
      </nav>
      <div className="sidebar-footer">
        <span className="muted">v1.0</span>
      </div>
    </aside>
  )
}