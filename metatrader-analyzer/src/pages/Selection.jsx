import React, { useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import { computeStats, computeScore } from '../features/strategy/selectors'
import { selectFilteredTrades } from '../features/trades/selectors'
import ThresholdEditor from '../components/ThresholdEditor'
import FilterBar from '../components/FilterBar'
import { getAlertThresholds } from '../shared/config/alerts'
import { usePrefsStore } from '../store/usePrefsStore'
import TooltipIcon from '../components/ui/TooltipIcon'
import RegimeSegmentation from '../components/RegimeSegmentation'
import StrategyGatingDetails from '../components/StrategyGatingDetails'
import LiveOpsSimulator from '../components/LiveOpsSimulator'
import WeekHourPerformance from '../components/charts/WeekHourPerformance'
import { Flex, Heading, HStack, Button, ButtonGroup, Switch, Select } from '@chakra-ui/react'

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

export default function Selection() {
  const { trades, filters, selectedStrategies, setSelectedStrategies } = useStore()
  const { scoreWeights, setScoreWeights, scoreWeightPresets, addScoreWeightPreset, removeScoreWeightPreset, gatingMinFilters, setGatingMinFilters, normalizeWeights, setNormalizeWeights } = usePrefsStore()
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

  const weightsForScoring = useMemo(() => {
    const sum = (Number(scoreWeights.pf||0)+Number(scoreWeights.wr||0)+Number(scoreWeights.recovery||0)+Number(scoreWeights.expectancy||0)+Number(scoreWeights.stability||0)) || 0
    if (!normalizeWeights || sum <= 0) return scoreWeights
    return {
      pf: scoreWeights.pf / sum,
      wr: scoreWeights.wr / sum,
      recovery: scoreWeights.recovery / sum,
      expectancy: scoreWeights.expectancy / sum,
      stability: scoreWeights.stability / sum,
    }
  }, [scoreWeights, normalizeWeights])

  const withScores = useMemo(() => stats.map(s => {
    const arr = byStrategyTrades.get(s.strategy) || []
    const extra = computeScore(s, arr, TH, weightsForScoring)
    return { ...s, ...extra }
  }), [stats, byStrategyTrades, TH, weightsForScoring])

  const gated = useMemo(() => {
    const minTrades = Number(gatingMinFilters?.minTrades || 0)
    const minPF = Number(gatingMinFilters?.minProfitFactor || 0)
    const maxDDM = Number(gatingMinFilters?.maxDrawdownMultiple || 0)
    return withScores.filter(s => {
      const okTrades = minTrades > 0 ? (s.total >= minTrades) : true
      const okPF = minPF > 0 ? ((Number.isFinite(s.profitFactor) ? s.profitFactor : 0) >= minPF) : true
      const okDDM = maxDDM > 0 ? ((s.ddMultiple || 0) <= maxDDM) : true
      return okTrades && okPF && okDDM
    })
  }, [withScores, gatingMinFilters])

  const [sortBy, setSortBy] = useState('score') // score | pf | wr | exp
  const [severityTab, setSeverityTab] = useState('all') // all | critical | warning | ok
  const [groupByStatus, setGroupByStatus] = useState(false)
  const [detail, setDetail] = useState(null) // { strategy, stats }
  const [showSegmentation, setShowSegmentation] = useState(false)

  const sorted = useMemo(() => {
    const arr = [...gated]
    if (sortBy === 'pf') return arr.sort((a,b)=> (Number.isFinite(b.profitFactor) ? b.profitFactor : -Infinity) - (Number.isFinite(a.profitFactor) ? a.profitFactor : -Infinity))
    if (sortBy === 'wr') return arr.sort((a,b)=> (b.winRate - a.winRate))
    if (sortBy === 'exp') return arr.sort((a,b)=> (b.expectancy - a.expectancy))
    return arr.sort((a,b)=> (b.score - a.score))
  }, [gated, sortBy])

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
    <>
      <Flex justify="space-between" align="center" className="header">
        <Heading size="lg">Selección de Estrategias</Heading>
        <FilterBar />
      </Flex>
      <div className="charts-rows">
        <ThresholdEditor />
        <section className="panel">
          <HStack spacing={3} align="center" className="actions">
            <span className="hint">Ordenar por</span>
            <Select value={sortBy} onChange={(e)=>setSortBy(e.target.value)} size="sm" maxW="180px">
              <option value="score">Score</option>
              <option value="pf">Profit Factor</option>
              <option value="wr">Win Rate</option>
              <option value="exp">Expectancy</option>
            </Select>
            <span className="hint" style={{ marginLeft: 12 }}>Severidad</span>
            <ButtonGroup size="sm" isAttached>
              {['all','critical','warning','ok'].map(tab => (
                <Button key={tab} variant={severityTab===tab?'solid':'outline'} colorScheme={severityTab===tab?'blue':'gray'} onClick={() => setSeverityTab(tab)}>
                  {tab === 'all' ? 'Todas' : tab === 'critical' ? 'Críticas' : tab === 'warning' ? 'Advertencias' : 'OK'}
                </Button>
              ))}
            </ButtonGroup>
            <Switch isChecked={groupByStatus} onChange={(e)=>setGroupByStatus(e.target.checked)} size="sm" ml={3}>Agrupar por estado</Switch>
          </HStack>
          <HStack spacing={3} align="center" style={{ marginTop: 8 }}>
            <HStack>
              <span className="hint">PF</span>
              <Select size="sm" value={scoreWeights.pf} onChange={e=>setScoreWeights({ ...scoreWeights, pf: Number(e.target.value) })}>
                {[0,0.05,0.1,0.15,0.2,0.25,0.3,0.35,0.4,0.45,0.5].map(v=> <option key={v} value={v}>{v.toFixed(2)}</option>)}
              </Select>
            </HStack>
            <HStack>
              <span className="hint">WR</span>
              <Select size="sm" value={scoreWeights.wr} onChange={e=>setScoreWeights({ ...scoreWeights, wr: Number(e.target.value) })}>
                {[0,0.05,0.1,0.15,0.2,0.25,0.3,0.35,0.4].map(v=> <option key={v} value={v}>{v.toFixed(2)}</option>)}
              </Select>
            </HStack>
            <HStack>
              <span className="hint">Recovery</span>
              <Select size="sm" value={scoreWeights.recovery} onChange={e=>setScoreWeights({ ...scoreWeights, recovery: Number(e.target.value) })}>
                {[0,0.05,0.1,0.15,0.2,0.25,0.3].map(v=> <option key={v} value={v}>{v.toFixed(2)}</option>)}
              </Select>
            </HStack>
            <HStack>
              <span className="hint">Expectancy</span>
              <Select size="sm" value={scoreWeights.expectancy} onChange={e=>setScoreWeights({ ...scoreWeights, expectancy: Number(e.target.value) })}>
                {[0,0.05,0.1,0.15,0.2].map(v=> <option key={v} value={v}>{v.toFixed(2)}</option>)}
              </Select>
            </HStack>
            <HStack>
              <span className="hint">Estabilidad</span>
              <Select size="sm" value={scoreWeights.stability} onChange={e=>setScoreWeights({ ...scoreWeights, stability: Number(e.target.value) })}>
                {[0,0.05,0.1,0.15,0.2].map(v=> <option key={v} value={v}>{v.toFixed(2)}</option>)}
              </Select>
            </HStack>
          </HStack>
          <HStack spacing={3} align="center" style={{ marginTop: 8 }}>
            <Switch isChecked={normalizeWeights} onChange={e=>setNormalizeWeights(e.target.checked)} size="sm">Normalizar pesos (suma=1)</Switch>
            <span className="hint">Suma: {(
              (Number(scoreWeights.pf||0)+Number(scoreWeights.wr||0)+Number(scoreWeights.recovery||0)+Number(scoreWeights.expectancy||0)+Number(scoreWeights.stability||0))
            ).toFixed(2)}</span>
          </HStack>
          <HStack spacing={3} align="center" style={{ marginTop: 8 }}>
            <Input placeholder="Nombre preset" id="score-preset-name" size="sm" />
            <Button variant="outline" size="sm" onClick={()=>{
              const el = document.getElementById('score-preset-name')
              const name = el ? el.value.trim() : ''
              if (name) addScoreWeightPreset(name, scoreWeights)
            }}>Guardar preset</Button>
            <Select placeholder="Cargar preset" size="sm" onChange={e=>{
              const p = scoreWeightPresets.find(x => x.name === e.target.value)
              if (p) setScoreWeights(p.weights)
            }}>
              {scoreWeightPresets.map(p => (<option key={p.name} value={p.name}>{p.name}</option>))}
            </Select>
            <Button variant="outline" size="sm" onClick={()=>{
              const el = document.getElementById('score-preset-name')
              const name = el ? el.value.trim() : ''
              if (name) removeScoreWeightPreset(name)
            }}>Eliminar preset</Button>
          </HStack>
          <HStack spacing={2} align="center" style={{ marginTop: 8 }}>
            {['Balanced','Risk-averse','Return-focused'].map(name => (
              <Button key={name} variant="outline" size="sm" onClick={()=>{
                const p = scoreWeightPresets.find(x => x.name === name)
                if (p) setScoreWeights(p.weights)
              }}>{name}</Button>
            ))}
          </HStack>
          <div className="actions" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 8 }}>
            <label>Min trades<input type="number" step="1" value={gatingMinFilters.minTrades} onChange={e=>setGatingMinFilters({ ...gatingMinFilters, minTrades: Number(e.target.value) })} /></label>
            <label>Min PF<input type="number" step="0.1" value={gatingMinFilters.minProfitFactor} onChange={e=>setGatingMinFilters({ ...gatingMinFilters, minProfitFactor: Number(e.target.value) })} /></label>
            <label>Max DD × mediana<input type="number" step="0.1" value={gatingMinFilters.maxDrawdownMultiple} onChange={e=>setGatingMinFilters({ ...gatingMinFilters, maxDrawdownMultiple: Number(e.target.value) })} /></label>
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
    </>
  )
}
