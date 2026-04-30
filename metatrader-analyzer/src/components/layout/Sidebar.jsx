import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FiGrid, FiBarChart2, FiList, FiChevronDown, FiCheckCircle, FiTarget, FiEdit, FiTrendingUp, FiShield, FiMenu, FiX, FiPieChart, FiUser, FiBriefcase } from 'react-icons/fi'

const navItems = [
  { to: '/dashboard', icon: FiGrid, label: 'Dashboard' },
  { to: '/portfolio', icon: FiPieChart, label: 'Portfolio' },
  { to: '/expectancy', icon: FiTarget, label: 'Esperanza' },
  { to: '/selection', icon: FiCheckCircle, label: 'Selección' },
]

const riskSubmenu = [
  { to: '/risk', label: 'Dashboard', icon: FiGrid },
  { to: '/risk?tab=personal', label: 'Perfil Personal', icon: FiUser },
  { to: '/risk?tab=funded', label: 'Perfil Fondeo', icon: FiBriefcase },
]

const bottomNavItems = [
  { to: '/trades', icon: FiList, label: 'Trades', badge: true },
  { to: '/mae-mfe', icon: FiTrendingUp, label: 'MAE/MFE' },
  { to: '/cleaner', icon: FiEdit, label: 'Editor CSV' },
]

const chartSubmenu = [
  { to: '/charts/equity', label: 'Equity' },
  { to: '/charts/underwater', label: 'Drawdown' },
  { to: '/charts/monthly', label: 'Mensual' },
  { to: '/charts/histogram', label: 'Histograma' },
  { to: '/charts/duration', label: 'Duración vs Retorno' },
  { to: '/charts/weekhour', label: 'Día y Hora' },
  { to: '/charts/dispersion', label: 'Dispersión' },
  { to: '/charts/correlation', label: 'Correlación' },
  { to: '/charts/rolling', label: 'Métricas Rodantes' },
  { to: '/charts/benchmark', label: 'Benchmark' },
]

export default function Sidebar({ tradesCount = 0, isOpen, onToggle }) {
  const location = useLocation()
  const isCharts = location.pathname.startsWith('/charts')
  const isRisk = location.pathname.startsWith('/risk')
  const [openCharts, setOpenCharts] = useState(isCharts)
  const [openRisk, setOpenRisk] = useState(isRisk)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024)

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    setOpenCharts(isCharts)
  }, [isCharts])

  useEffect(() => {
    setOpenRisk(isRisk)
  }, [isRisk])

  const NavItem = ({ to, icon: Icon, label, badge, exact = false }) => (
    <NavLink
      to={to}
      end={exact}
      className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
    >
      {Icon && <span className="nav-icon"><Icon /></span>}
      <span className="nav-label">{label}</span>
      {badge && tradesCount > 0 && <span className="badge">{tradesCount}</span>}
    </NavLink>
  )

  const sidebarContent = (
    <>
      <div className="sidebar-header">
        <div className="brand">
          <span className="brand-icon">📊</span>
          <span className="brand-text">MT Analyzer</span>
        </div>
        {isMobile && (
          <button className="sidebar-close" onClick={onToggle} aria-label="Cerrar menú">
            <FiX />
          </button>
        )}
      </div>

      <nav className="nav">
        <div className="nav-section">
          <span className="nav-section-label">Principal</span>
          {navItems.map(item => (
            <NavItem key={item.to} {...item} />
          ))}
        </div>

        <div className="nav-section">
          <span className="nav-section-label">Riesgo</span>
          <button
            className={`nav-item has-submenu ${isRisk ? 'active' : ''}`}
            onClick={() => setOpenRisk(prev => !prev)}
          >
            <span className="nav-icon"><FiShield /></span>
            <span className="nav-label">Risk Control</span>
            <motion.span
              className="nav-caret"
              animate={{ rotate: openRisk ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <FiChevronDown />
            </motion.span>
          </button>

          <AnimatePresence>
            {openRisk && (
              <motion.div
                className="subnav"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {riskSubmenu.map(item => {
                  const Icon = item.icon
                  const isActiveMatch = location.pathname + location.search === item.to
                  return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={() => `nav-item subnav-item ${isActiveMatch ? 'active' : ''}`}
                  >
                    {Icon && <span className="nav-icon"><Icon /></span>}
                    <span className="nav-label">{item.label}</span>
                  </NavLink>
                  )
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="nav-section">
          <span className="nav-section-label">Visualización</span>
          <button
            className={`nav-item has-submenu ${isCharts ? 'active' : ''}`}
            onClick={() => setOpenCharts(prev => !prev)}
          >
            <span className="nav-icon"><FiBarChart2 /></span>
            <span className="nav-label">Gráficos</span>
            <motion.span
              className="nav-caret"
              animate={{ rotate: openCharts ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <FiChevronDown />
            </motion.span>
          </button>

          <AnimatePresence>
            {openCharts && (
              <motion.div
                className="subnav"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {chartSubmenu.map(item => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `nav-item subnav-item ${isActive ? 'active' : ''}`}
                  >
                    {item.label}
                  </NavLink>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="nav-section">
          <span className="nav-section-label">Herramientas</span>
          {bottomNavItems.map(item => (
            <NavItem key={item.to} {...item} />
          ))}
        </div>
      </nav>

      <div className="sidebar-footer">
        <span className="muted">v1.0</span>
      </div>
    </>
  )

  return (
    <>
      {isMobile && (
        <button className="sidebar-toggle" onClick={onToggle} aria-label="Abrir menú">
          <FiMenu />
        </button>
      )}

      {isMobile ? (
        <AnimatePresence>
          {isOpen && (
            <>
              <motion.div
                className="sidebar-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onToggle}
              />
              <motion.aside
                className="sidebar open"
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              >
                {sidebarContent}
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      ) : (
        <aside className="sidebar">
          {sidebarContent}
        </aside>
      )}
    </>
  )
}