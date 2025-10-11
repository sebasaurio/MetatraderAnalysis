export default function Sidebar({ activeId, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="brand">Metatrader Analyzer</div>
      <nav className="nav">
        <a className={`nav-item ${activeId === 'top' ? 'active' : ''}`} href="#top" onClick={(e)=>{e.preventDefault(); onNavigate?.('top')}}>Dashboard</a>
        <a className={`nav-item ${activeId === 'chart-equity' ? 'active' : ''}`} href="#chart-equity" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-equity')}}>Equity</a>
        <a className={`nav-item ${activeId === 'chart-underwater' ? 'active' : ''}`} href="#chart-underwater" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-underwater')}}>Drawdown</a>
        <a className={`nav-item ${activeId === 'chart-monthly' ? 'active' : ''}`} href="#chart-monthly" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-monthly')}}>Mensual</a>
        <a className={`nav-item ${activeId === 'chart-histogram' ? 'active' : ''}`} href="#chart-histogram" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-histogram')}}>Histograma</a>
        <a className={`nav-item ${activeId === 'chart-duration-return' ? 'active' : ''}`} href="#chart-duration-return" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-duration-return')}}>Duración vs Retorno</a>
        <a className={`nav-item ${activeId === 'chart-weekhour' ? 'active' : ''}`} href="#chart-weekhour" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-weekhour')}}>Día y Hora</a>
        <a className={`nav-item ${activeId === 'chart-dispersion' ? 'active' : ''}`} href="#chart-dispersion" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-dispersion')}}>Dispersion</a>
        <a className={`nav-item ${activeId === 'chart-correlation' ? 'active' : ''}`} href="#chart-correlation" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-correlation')}}>Correlación</a>
        <a className={`nav-item ${activeId === 'chart-rolling' ? 'active' : ''}`} href="#chart-rolling" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-rolling')}}>Métricas Rodantes</a>
        <a className={`nav-item ${activeId === 'chart-trades' ? 'active' : ''}`} href="#chart-trades" onClick={(e)=>{e.preventDefault(); onNavigate?.('chart-trades')}}>Tabla de Trades</a>
      </nav>
      <div className="sidebar-footer">
        <span className="muted">v1.0</span>
      </div>
    </aside>
  )
}