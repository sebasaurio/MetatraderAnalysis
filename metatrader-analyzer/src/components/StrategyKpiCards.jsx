import { useMemo, useState } from 'react'
import Card from './ui/Card'
import { computeStats } from '../features/strategy/selectors'
import TooltipIcon from './ui/TooltipIcon'
import { getAlertThresholds } from '../shared/config/alerts'
import { FiChevronDown, FiChevronRight } from 'react-icons/fi'
import { usePrefsStore } from '../store/usePrefsStore'
import { useStore } from '../store/useStore'

function tagClass(level) {
  if (level === 'critical') return 'tag tag-critical'
  if (level === 'warning') return 'tag tag-warning'
  return 'tag tag-ok'
}

function assessProfitFactor(pf, TH) {
  if (!Number.isFinite(pf)) return 'ok'
  if (pf < TH.profitFactor.critical) return 'critical'
  if (pf < TH.profitFactor.warning) return 'warning'
  return 'ok'
}

function assessWinRate(wr, TH) {
  const pct = (wr || 0) * 100
  if (pct < TH.winRatePct.critical) return 'critical'
  if (pct < TH.winRatePct.warning) return 'warning'
  return 'ok'
}

function median(arr) {
  const a = arr.filter(v => Number.isFinite(v)).sort((x, y) => x - y)
  const n = a.length
  if (!n) return 0
  const m = Math.floor(n / 2)
  return n % 2 ? a[m] : (a[m - 1] + a[m]) / 2
}

function assessDrawdown(maxDdAbs, trades, TH) {
  const base = median(trades.map(t => Math.abs(Number(t.netProfit || 0))))
  const dd = Math.abs(Number(maxDdAbs || 0))
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.critical) return 'critical'
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.warning) return 'warning'
  return 'ok'
}

function assessStagnation(days, TH) {
  if (days > TH.stagnationDays.critical) return 'critical'
  if (days > TH.stagnationDays.warning) return 'warning'
  return 'ok'
}

function levelScore(level) {
  if (level === 'critical') return 3
  if (level === 'warning') return 2
  return 1
}

export default function StrategyKpiCards({ trades, selectedStrategies = [], onSelectStrategies }) {
  const stats = useMemo(() => computeStats(trades), [trades])
  const set = useMemo(() => new Set(selectedStrategies), [selectedStrategies])
  const shown = stats // Show all strategies (context), filtering only happens via visual dimming
  const TH = useMemo(() => getAlertThresholds(), [])
  const {
    sortBySeverity,
    groupByStatus,
    compactMode,
    severityTabs = ['all'],
    setSortBySeverity,
    setGroupByStatus,
    setCompactMode,
    setSeverityTabs,
  } = usePrefsStore()
  const { strategyWeights, setStrategyWeight } = useStore()
  const [collapsed, setCollapsed] = useState(() => new Set())

  function toggleSeverity(tab) {
    if (tab === 'all') {
      setSeverityTabs(['all'])
      return
    }
    
    let newTabs = severityTabs.includes('all') ? [] : [...severityTabs]
    
    if (newTabs.includes(tab)) {
      newTabs = newTabs.filter(t => t !== tab)
    } else {
      newTabs.push(tab)
    }
    
    if (newTabs.length === 0) {
      setSeverityTabs(['all'])
    } else {
      setSeverityTabs(newTabs)
    }
  }

  const sorted = useMemo(() => {
    if (!sortBySeverity) return shown
    const withScore = shown.map(s => {
      const wr = (s.winRate || 0)
      const pf = s.profitFactor
      const ddLevel = assessDrawdown(s.maxDdAbs, trades.filter(t => (t.strategy || 'Unknown') === s.strategy), TH)
      const wrLevel = assessWinRate(wr, TH)
      const pfLevel = assessProfitFactor(pf, TH)
      const stgLevel = assessStagnation(s.daysSinceHigh || 0, TH)
      const score = Math.max(levelScore(ddLevel), levelScore(wrLevel), levelScore(pfLevel), levelScore(stgLevel))
      return { s, score }
    })
    return withScore.sort((a, b) => b.score - a.score).map(x => x.s)
  }, [shown, trades, TH, sortBySeverity])

  function sparklinePoints(strategy) {
    const arr = trades.filter(t => (t.strategy || 'Unknown') === strategy)
      .slice()
      .sort((a, b) => new Date(a.closeTime || a.time || a.exitTime || 0) - new Date(b.closeTime || b.time || b.exitTime || 0))
    let cum = 0
    const series = arr.map(t => { cum += Number(t.netProfit || 0); return cum })
    const n = series.length
    if (n === 0) return ''
    const min = Math.min(0, ...series)
    const max = Math.max(0, ...series)
    const w = 64, h = 24, pad = 2
    return series.map((y, i) => {
      const x = pad + (n <= 1 ? 0 : ((w - 2 * pad) * i / (n - 1)))
      const yn = max === min ? 0.5 : ((y - min) / (max - min))
      const yp = h - pad - yn * (h - 2 * pad)
      return `${x.toFixed(1)},${yp.toFixed(1)}`
    }).join(' ')
  }

  function toggleCollapse(strategy) {
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(strategy)) next.delete(strategy)
      else next.add(strategy)
      return next
    })
  }

  function collapseAll() { setCollapsed(new Set(sorted.map(s => s.strategy))) }
  function expandAll() { setCollapsed(new Set()) }

  function handleCardClick(e, strategy) {
    if (!onSelectStrategies) return
    const set = new Set(selectedStrategies || [])
    const multi = e.ctrlKey || e.shiftKey || e.metaKey
    if (multi) {
      if (set.has(strategy)) set.delete(strategy)
      else set.add(strategy)
      const next = Array.from(set)
      onSelectStrategies(next)
    } else {
      if (set.has(strategy) && set.size === 1) {
        onSelectStrategies([])
      } else {
        onSelectStrategies([strategy])
      }
    }
  }

  return (
    <div>
      <div className="kpi-controls">
        <label><input type="checkbox" checked={sortBySeverity} onChange={e => setSortBySeverity(e.target.checked)} /> Ordenar por severidad</label>
        <label><input type="checkbox" checked={groupByStatus} onChange={e => setGroupByStatus(e.target.checked)} /> Agrupar por estado</label>
        <label><input type="checkbox" checked={compactMode} onChange={e => setCompactMode(e.target.checked)} /> Modo compacto</label>
        <button onClick={expandAll}>Expandir todas</button>
        <button onClick={collapseAll}>Ocultar todas</button>
      </div>
      <div className="kpi-tabs">
        {['all','critical','warning','ok'].map(tab => (
          <button
            key={tab}
            className={`kpi-tab ${severityTabs.includes(tab) ? 'active' : ''}`}
            onClick={() => toggleSeverity(tab)}
          >
            {tab === 'all' ? 'Todas' : tab === 'critical' ? 'Críticas' : tab === 'warning' ? 'Advertencias' : 'OK'}
          </button>
        ))}
      </div>
      {!groupByStatus && (
        <div className="kpi-section">
        <div className="cards">
        {sorted.map(s => {
          const wr = (s.winRate || 0)
          const pf = (s.profitFactor)
          const ddLevel = assessDrawdown(s.maxDdAbs, trades.filter(t => (t.strategy || 'Unknown') === s.strategy), TH)
          const wrLevel = assessWinRate(wr, TH)
          const pfLevel = assessProfitFactor(pf, TH)
                    const stgLevel = assessStagnation(s.daysSinceHigh || 0, TH)
                    const maxLevel = [ddLevel, wrLevel, pfLevel, stgLevel].sort((a,b)=>levelScore(b)-levelScore(a))[0]
                    const isCollapsed = collapsed.has(s.strategy)
          const isActive = selectedStrategies.length > 0 && selectedStrategies.includes(s.strategy)
          
          const isSeverityMatch = severityTabs.includes('all') || severityTabs.includes(maxLevel)
          const isStrategySelected = selectedStrategies.length > 0 && selectedStrategies.includes(s.strategy)
          
          const isDimmed = !isSeverityMatch || (selectedStrategies.length > 0 && !isStrategySelected)
          const style = isDimmed ? { opacity: 0.4, filter: 'grayscale(50%)', transition: 'all 0.2s' } : { transition: 'all 0.2s' }

          const weight = strategyWeights[s.strategy] ?? 1.0

          return (
            <Card
              key={s.strategy}
              title={s.strategy}
              active={isActive}
              onClick={(e) => handleCardClick(e, s.strategy)}
              style={style}
            right={
              <span className="kpi-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <div onClick={e => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>x</span>
                    <input 
                        type="number" 
                        step="0.1" 
                        min="0" 
                        max="10"
                        value={weight} 
                        onChange={(e) => {
                            const val = parseFloat(e.target.value)
                            if (!Number.isNaN(val)) setStrategyWeight(s.strategy, val)
                        }}
                        style={{ 
                            width: '50px', 
                            background: '#1f2937', 
                            border: '1px solid #374151', 
                            borderRadius: '4px', 
                            color: '#f3f4f6', 
                            padding: '0 4px',
                            fontSize: '0.85rem'
                        }}
                    />
                </div>
                {s.total} trades
                <button className="icon-btn" onClick={(e) => { e.stopPropagation(); toggleCollapse(s.strategy) }} aria-label={isCollapsed ? 'Expandir' : 'Ocultar'}>
                  {isCollapsed ? <FiChevronRight /> : <FiChevronDown />}
                </button>
              </span>
            }
          >
            {!isCollapsed && (
              compactMode ? (
                <div className="kpi-compact">
                  <div className="ring" style={{ '--deg': `${Math.max(0, Math.min(1, wr)) * 360}deg` }}>
                    <span className="ring-inner"></span>
                    <span className="ring-label">{(wr * 100).toFixed(0)}%</span>
                  </div>
                  <div className="chips">
                    <span className={`chip ${tagClass(wrLevel)}`}>WR {(wr * 100).toFixed(0)}%</span>
                    <span className={`chip ${tagClass(pfLevel)}`}>PF {Number.isFinite(pf) ? pf.toFixed(2) : '∞'}</span>
                    <span className={`chip ${tagClass(ddLevel)}`}>DD {(s.maxDdAbs || 0).toFixed(2)}</span>
                  </div>
                  <svg className="sparkline" width="64" height="24" viewBox="0 0 64 24">
                    <polyline points={sparklinePoints(s.strategy)} fill="none" strokeWidth="1.5" />
                  </svg>
                </div>
              ) : (
                <div className="kpi-grid">
                  <div className="kpi-item">
                    <div className="metric-label">Win rate <TooltipIcon text="Proporción de trades ganadores sobre el total." /></div>
                    <div className="metric-value"><span className={wr >= (TH.winRatePct.warning/100) ? 'pos' : 'neg'}>{(wr * 100).toFixed(1)}%</span> <span className={tagClass(wrLevel)}>{wrLevel}</span></div>
                  </div>
                  <div className="kpi-item">
                    <div className="metric-label">Profit factor <TooltipIcon text="Suma de ganancias / suma de pérdidas absolutas." /></div>
                    <div className="metric-value"><span className={(Number.isFinite(pf) && pf >= TH.profitFactor.warning) ? 'pos' : 'neg'}>{Number.isFinite(pf) ? pf.toFixed(2) : '∞'}</span> <span className={tagClass(pfLevel)}>{pfLevel}</span></div>
                  </div>
                  <div className="kpi-item">
                    <div className="metric-label">Max drawdown <TooltipIcon text="Caída máxima desde el pico de equity acumulado." /></div>
                    <div className="metric-value"><span className={s.maxDdAbs > 0 ? 'neg' : 'pos'}>{(s.maxDdAbs || 0).toFixed(2)}</span> <span className={tagClass(ddLevel)}>{ddLevel}</span></div>
                  </div>
                  <div className="kpi-item">
                    <div className="metric-label">Stagnation <TooltipIcon text="Días desde el último máximo de equity." /></div>
                    <div className="metric-value"><span>{Math.floor(s.daysSinceHigh||0)} d</span> <span className={tagClass(stgLevel)}>{stgLevel}</span></div>
                  </div>
                </div>
              )
            )}
          </Card>
          )
        })}
        </div>
        </div>
      )}
      {groupByStatus && (
        <>
          {['critical','warning','ok'].map(level => {
            const cards = sorted.filter(s => {
              const wr = (s.winRate || 0)
              const pf = s.profitFactor
              const ddLevel = assessDrawdown(s.maxDdAbs, trades.filter(t => (t.strategy || 'Unknown') === s.strategy), TH)
              const wrLevel = assessWinRate(wr, TH)
              const pfLevel = assessProfitFactor(pf, TH)
              const maxLevel = [ddLevel, wrLevel, pfLevel].sort((a,b)=>levelScore(b)-levelScore(a))[0]
              return maxLevel === level
            })
            if (!cards.length) return null
            const titleMap = { critical: 'Críticas', warning: 'Advertencias', ok: 'OK' }
            return (
              <div key={level} className="kpi-section">
                <h3 className={`section-title ${level}`}>{titleMap[level]} ({cards.length})</h3>
                <div className="cards">
                  {cards.map(s => {
                    const wr = (s.winRate || 0)
                    const pf = (s.profitFactor)
                    const ddLevel = assessDrawdown(s.maxDdAbs, trades.filter(t => (t.strategy || 'Unknown') === s.strategy), TH)
                    const wrLevel = assessWinRate(wr, TH)
                    const pfLevel = assessProfitFactor(pf, TH)
                    const stgLevel = assessStagnation(s.daysSinceHigh || 0, TH)
                    const isCollapsed = collapsed.has(s.strategy)
                    const isActive = selectedStrategies.length > 0 && selectedStrategies.includes(s.strategy)
                    
                    const isSeverityMatch = severityTabs.includes('all') || severityTabs.includes(level)
                    const isStrategySelected = selectedStrategies.length > 0 && selectedStrategies.includes(s.strategy)

                    const isDimmed = !isSeverityMatch || (selectedStrategies.length > 0 && !isStrategySelected)
                    const style = isDimmed ? { opacity: 0.4, filter: 'grayscale(50%)', transition: 'all 0.2s' } : { transition: 'all 0.2s' }
                    const weight = strategyWeights[s.strategy] ?? 1.0

                    return (
                      <Card
                        key={s.strategy}
                        title={s.strategy}
                        active={isActive}
                        style={style}
                        onClick={(e) => handleCardClick(e, s.strategy)}
                        right={
                          <span className="kpi-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <div onClick={e => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>x</span>
                                <input 
                                    type="number" 
                                    step="0.1" 
                                    min="0" 
                                    max="10"
                                    value={weight} 
                                    onChange={(e) => {
                                        const val = parseFloat(e.target.value)
                                        if (!Number.isNaN(val)) setStrategyWeight(s.strategy, val)
                                    }}
                                    style={{ 
                                        width: '50px', 
                                        background: '#1f2937', 
                                        border: '1px solid #374151', 
                                        borderRadius: '4px', 
                                        color: '#f3f4f6', 
                                        padding: '0 4px',
                                        fontSize: '0.85rem'
                                    }}
                                />
                            </div>
                            {s.total} trades
                            <button className="icon-btn" onClick={(e) => { e.stopPropagation(); toggleCollapse(s.strategy) }} aria-label={isCollapsed ? 'Expandir' : 'Ocultar'}>
                              {isCollapsed ? <FiChevronRight /> : <FiChevronDown />}
                            </button>
                          </span>
                        }
                      >
                        {!isCollapsed && (
                          compactMode ? (
                            <div className="kpi-compact">
                              <div className="ring" style={{ '--deg': `${Math.max(0, Math.min(1, wr)) * 360}deg` }}>
                                <span className="ring-inner"></span>
                                <span className="ring-label">{(wr * 100).toFixed(0)}%</span>
                              </div>
                              <div className="chips">
                                <span className={`chip ${tagClass(wrLevel)}`}>WR {(wr * 100).toFixed(0)}%</span>
                                <span className={`chip ${tagClass(pfLevel)}`}>PF {Number.isFinite(pf) ? pf.toFixed(2) : '∞'}</span>
                                <span className={`chip ${tagClass(ddLevel)}`}>DD {(s.maxDdAbs || 0).toFixed(2)}</span>
                              </div>
                              <svg className="sparkline" width="64" height="24" viewBox="0 0 64 24">
                                <polyline points={sparklinePoints(s.strategy)} fill="none" strokeWidth="1.5" />
                              </svg>
                            </div>
                          ) : (
                            <div className="kpi-grid">
                              <div className="kpi-item">
                                <div className="metric-label">Win rate <TooltipIcon text="Proporción de trades ganadores sobre el total." /></div>
                                <div className="metric-value"><span className={wr >= (TH.winRatePct.warning/100) ? 'pos' : 'neg'}>{(wr * 100).toFixed(1)}%</span> <span className={tagClass(wrLevel)}>{wrLevel}</span></div>
                              </div>
                              <div className="kpi-item">
                                <div className="metric-label">Profit factor <TooltipIcon text="Suma de ganancias / suma de pérdidas absolutas." /></div>
                                <div className="metric-value"><span className={(Number.isFinite(pf) && pf >= TH.profitFactor.warning) ? 'pos' : 'neg'}>{Number.isFinite(pf) ? pf.toFixed(2) : '∞'}</span> <span className={tagClass(pfLevel)}>{pfLevel}</span></div>
                              </div>
                              <div className="kpi-item">
                                <div className="metric-label">Max drawdown <TooltipIcon text="Caída máxima desde el pico de equity acumulado." /></div>
                                <div className="metric-value"><span className={s.maxDdAbs > 0 ? 'neg' : 'pos'}>{(s.maxDdAbs || 0).toFixed(2)}</span> <span className={tagClass(ddLevel)}>{ddLevel}</span></div>
                              </div>
                              <div className="kpi-item">
                                <div className="metric-label">Stagnation <TooltipIcon text="Días desde el último máximo de equity." /></div>
                                <div className="metric-value"><span>{Math.floor(s.daysSinceHigh||0)} d</span> <span className={tagClass(stgLevel)}>{stgLevel}</span></div>
                              </div>
                            </div>
                          )
                        )}
                      </Card>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </>
      )}
    </div>
  )
}