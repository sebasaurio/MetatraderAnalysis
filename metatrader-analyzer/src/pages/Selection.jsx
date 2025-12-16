import React, { useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import { computeStats } from '../features/strategy/selectors'
import { selectFilteredTrades } from '../features/trades/selectors'
import ThresholdEditor from '../components/ThresholdEditor'
import FilterBar from '../components/FilterBar'
import { getAlertThresholds } from '../shared/config/alerts'
import TooltipIcon from '../components/ui/TooltipIcon'
import RegimeSegmentation from '../components/RegimeSegmentation'
import StrategyGatingDetails from '../components/StrategyGatingDetails'
import LiveOpsSimulator from '../components/LiveOpsSimulator'
import WeekHourPerformance from '../components/charts/WeekHourPerformance'

function median(arr) {
  const a = arr.filter(v => Number.isFinite(v)).sort((x, y) => x - y)
  const n = a.length
  if (!n) return 0
  const m = Math.floor(n / 2)
  return n % 2 ? a[m] : (a[m - 1] + a[m]) / 2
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

function assessDrawdown(maxDdAbs, strategyTrades, TH) {
  const base = median(strategyTrades.map(t => Math.abs(Number(t.netProfit || 0))))
  const dd = Math.abs(Number(maxDdAbs || 0))
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.critical) return 'critical'
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.warning) return 'warning'
  return 'ok'
}

function levelScore(level) {
  if (level === 'critical') return 3
  if (level === 'warning') return 2
  return 1
}

function computeScore(s, strategyTrades, TH) {
  const wrPct = (s.winRate || 0) * 100
  const pf = s.profitFactor
  const ddLevel = assessDrawdown(s.maxDdAbs, strategyTrades, TH)
  const wrLevel = assessWinRate(s.winRate, TH)
  const pfLevel = assessProfitFactor(pf, TH)
  const maxLevel = [ddLevel, wrLevel, pfLevel].sort((a,b)=>levelScore(b)-levelScore(a))[0]

  const medAbs = median(strategyTrades.map(t => Math.abs(Number(t.netProfit || 0)))) || 1
  const ddMultiple = s.maxDdAbs > 0 ? (s.maxDdAbs / medAbs) : 0

  const pfScore = Number.isFinite(pf) ? Math.min(pf / TH.profitFactor.warning, 3) : 2.5
  const wrScore = Math.min(wrPct / TH.winRatePct.warning, 3)
  const recoveryScore = Number.isFinite(s.recoveryFactor) ? Math.min(s.recoveryFactor / 2, 3) : 2
  const expectancyScore = Math.max(0, s.expectancy) / medAbs
  const stabilityScore = 1 / (1 + (s.ulcerIndexPct || 0) / 10)
  const ddPenalty = 1 / (1 + ddMultiple)

  const score = (
    0.35 * pfScore +
    0.25 * wrScore +
    0.2 * recoveryScore +
    0.1 * expectancyScore +
    0.1 * stabilityScore
  ) * ddPenalty

  return { score, ddLevel, wrLevel, pfLevel, maxLevel }
}

function tagClass(level) {
  if (level === 'critical') return 'tag tag-critical'
  if (level === 'warning') return 'tag tag-warning'
  return 'tag tag-ok'
}

function dominantGatingReason(s, trades, TH) {
  const wrPct = (s.winRate || 0) * 100
  const pf = s.profitFactor
  const medAbs = median(trades.map(t => Math.abs(Number(t.netProfit || 0)))) || 1
  const ddMultiple = s.maxDdAbs > 0 ? (s.maxDdAbs / medAbs) : 0
  const wrLevel = assessWinRate(s.winRate, TH)
  const pfLevel = assessProfitFactor(pf, TH)
  const ddLevel = assessDrawdown(s.maxDdAbs, trades, TH)
  const levelOrder = { critical: 3, warning: 2, ok: 1 }
  const candidates = [
    { key: 'dd', level: ddLevel, text: `DD relativo elevado (${ddMultiple.toFixed(2)}× mediana)` },
    { key: 'wr', level: wrLevel, text: `Win rate bajo (${wrPct.toFixed(1)}%)` },
    { key: 'pf', level: pfLevel, text: Number.isFinite(pf) ? `PF bajo (${pf.toFixed(2)})` : 'PF indef.' },
  ]
  candidates.sort((a,b)=> levelOrder[b.level] - levelOrder[a.level])
  return candidates[0]?.text || 'OK'
}

import { Box, Flex, Heading } from '@chakra-ui/react'

export default function Selection() {
  const { trades, filters, selectedStrategies, setSelectedStrategies } = useStore()
  const TH = useMemo(() => getAlertThresholds(), [])
  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])
  const stats = useMemo(() => computeStats(filteredTrades), [filteredTrades])

  const byStrategyTrades = useMemo(() => {
    const map = new Map()
    for (const t of filteredTrades) {
      const k = t.strategy || 'Unknown'
      const arr = map.get(k) || []
      arr.push(t)
      map.set(k, arr)
    }
    return map
  }, [filteredTrades])

  const withScores = useMemo(() => stats.map(s => {
    const arr = byStrategyTrades.get(s.strategy) || []
    const extra = computeScore(s, arr, TH)
    return { ...s, ...extra }
  }), [stats, byStrategyTrades, TH])

  const [sortBy, setSortBy] = useState('score') // score | pf | wr | exp
  const [severityTab, setSeverityTab] = useState('all') // all | critical | warning | ok
  const [groupByStatus, setGroupByStatus] = useState(false)
  const [detail, setDetail] = useState(null) // { strategy, stats }
  const [showSegmentation, setShowSegmentation] = useState(false)

  const sorted = useMemo(() => {
    const arr = [...withScores]
    if (sortBy === 'pf') return arr.sort((a,b)=> (Number.isFinite(b.profitFactor) ? b.profitFactor : -Infinity) - (Number.isFinite(a.profitFactor) ? a.profitFactor : -Infinity))
    if (sortBy === 'wr') return arr.sort((a,b)=> (b.winRate - a.winRate))
    if (sortBy === 'exp') return arr.sort((a,b)=> (b.expectancy - a.expectancy))
    return arr.sort((a,b)=> (b.score - a.score))
  }, [withScores, sortBy])

  const filteredByTab = useMemo(() => {
    if (severityTab === 'all') return sorted
    return sorted.filter(s => s.maxLevel === severityTab)
  }, [sorted, severityTab])

  function toggle(strategy) {
    const set = new Set(selectedStrategies || [])
    if (set.has(strategy)) set.delete(strategy)
    else set.add(strategy)
    setSelectedStrategies(Array.from(set))
  }

  return (
    <Box p={6}>
      <Flex direction="column" gap={4} mb={6}>
        <Heading size="lg" color="white">Selección de Estrategias</Heading>
        <FilterBar />
      </Flex>
      <div className="charts-rows">
        <ThresholdEditor />
        <section className="panel">
          <div className="actions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="hint">Ordenar por</span>
            <select value={sortBy} onChange={(e)=>setSortBy(e.target.value)}>
              <option value="score">Score</option>
              <option value="pf">Profit Factor</option>
              <option value="wr">Win Rate</option>
              <option value="exp">Expectancy</option>
            </select>
            <span className="hint" style={{ marginLeft: 12 }}>Severidad</span>
            {['all','critical','warning','ok'].map(tab => (
              <button
                key={tab}
                className={`kpi-tab ${severityTab === tab ? 'active' : ''}`}
                onClick={() => setSeverityTab(tab)}
              >
                {tab === 'all' ? 'Todas' : tab === 'critical' ? 'Críticas' : tab === 'warning' ? 'Advertencias' : 'OK'}
              </button>
            ))}
            <label style={{ marginLeft: 12 }}>
              <input type="checkbox" checked={groupByStatus} onChange={(e)=>setGroupByStatus(e.target.checked)} /> Agrupar por estado
            </label>
          </div>
          {!groupByStatus && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Sel</th>
                    <th>Estrategia</th>
                    <th>Score</th>
                    <th>PF</th>
                    <th>WR</th>
                    <th>Expectancy</th>
                    <th>Calmar</th>
                    <th>Sharpe</th>
                    <th>Sortino</th>
                    <th>Ulcer Index</th>
                    <th>Severidad</th>
                    <th>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredByTab.map(s => (
                    <tr key={s.strategy} className={selectedStrategies.includes(s.strategy) ? 'row-highlight' : ''}>
                      <td><input type="checkbox" checked={selectedStrategies.includes(s.strategy)} onChange={()=>toggle(s.strategy)} /></td>
                      <td>{s.strategy}</td>
                      <td>{s.score.toFixed(2)}</td>
                      <td>{Number.isFinite(s.profitFactor) ? s.profitFactor.toFixed(2) : '∞'}</td>
                      <td>{(s.winRate * 100).toFixed(1)}%</td>
                      <td className={(s.expectancy>=0)?'pos':'neg'}>{s.expectancy.toFixed(2)}</td>
                      <td>{Number.isFinite(s.calmarRatio) ? s.calmarRatio.toFixed(2) : '∞'}</td>
                      <td>{Number.isFinite(s.sharpeLike) ? s.sharpeLike.toFixed(2) : '∞'}</td>
                      <td>{Number.isFinite(s.sortinoLike) ? s.sortinoLike.toFixed(2) : '∞'}</td>
                      <td>{(s.ulcerIndexPct || 0).toFixed(2)}%</td>
                      <td>
                        <span className={tagClass(s.maxLevel)}>{s.maxLevel}</span>
                        <TooltipIcon text={dominantGatingReason(s, byStrategyTrades.get(s.strategy) || [], TH)} />
                      </td>
                      <td>
                        <button className="btn-secondary" onClick={()=>setDetail({ strategy: s.strategy, stats: s })}>Ver</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {groupByStatus && (
            <div className="grouped-sections">
              {(severityTab === 'all' ? ['critical','warning','ok'] : [severityTab]).map(level => {
                const rows = sorted.filter(s => s.maxLevel === level)
                if (!rows.length) return null
                const titleMap = { critical: 'Críticas', warning: 'Advertencias', ok: 'OK' }
                return (
                  <div key={level} className="kpi-section">
                    <h3 className={`section-title ${level}`}>{titleMap[level]} ({rows.length})</h3>
                    <div className="table-wrap">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Sel</th>
                            <th>Estrategia</th>
                            <th>Score</th>
                            <th>PF</th>
                            <th>WR</th>
                            <th>Expectancy</th>
                            <th>Calmar</th>
                            <th>Sharpe</th>
                            <th>Sortino</th>
                            <th>Ulcer Index</th>
                            <th>Severidad</th>
                            <th>Detalle</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map(s => (
                            <tr key={s.strategy} className={selectedStrategies.includes(s.strategy) ? 'row-highlight' : ''}>
                              <td><input type="checkbox" checked={selectedStrategies.includes(s.strategy)} onChange={()=>toggle(s.strategy)} /></td>
                              <td>{s.strategy}</td>
                              <td>{s.score.toFixed(2)}</td>
                              <td>{Number.isFinite(s.profitFactor) ? s.profitFactor.toFixed(2) : '∞'}</td>
                              <td>{(s.winRate * 100).toFixed(1)}%</td>
                              <td className={(s.expectancy>=0)?'pos':'neg'}>{s.expectancy.toFixed(2)}</td>
                              <td>{Number.isFinite(s.calmarRatio) ? s.calmarRatio.toFixed(2) : '∞'}</td>
                              <td>{Number.isFinite(s.sharpeLike) ? s.sharpeLike.toFixed(2) : '∞'}</td>
                              <td>{Number.isFinite(s.sortinoLike) ? s.sortinoLike.toFixed(2) : '∞'}</td>
                              <td>{(s.ulcerIndexPct || 0).toFixed(2)}%</td>
                              <td>
                                <span className={tagClass(s.maxLevel)}>{s.maxLevel}</span>
                                <TooltipIcon text={dominantGatingReason(s, byStrategyTrades.get(s.strategy) || [], TH)} />
                              </td>
                              <td>
                                <button className="btn-secondary" onClick={()=>setDetail({ strategy: s.strategy, stats: s })}>Ver</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <p className="hint">El score combina PF, WR, recuperación, estabilidad y expectancy, penalizado por drawdown relativo. Usa los umbrales para ajustar sensibilidad.</p>
        </section>
        <LiveOpsSimulator trades={filteredTrades} selectedStrategies={selectedStrategies} />
        <section className="panel">
          <div className="actions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label><input type="checkbox" checked={showSegmentation} onChange={(e)=>setShowSegmentation(e.target.checked)} /> Mostrar segmentación por día/hora</label>
          </div>
          {showSegmentation && (
            <WeekHourPerformance trades={filteredTrades} selectedStrategies={selectedStrategies} />
          )}
        </section>
        <section className="panel">
          <div className="actions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label>Mostrar segmentación por régimen</label>
          </div>
          <RegimeSegmentation trades={filteredTrades} selectedStrategies={selectedStrategies} />
        </section>
      </div>
      {detail && (
        <StrategyGatingDetails
          strategy={detail.strategy}
          stats={detail.stats}
          trades={byStrategyTrades.get(detail.strategy) || []}
          onClose={()=>setDetail(null)}
        />
      )}
    </Box>
  )
}