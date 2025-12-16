import React, { useMemo, useState } from 'react'
import {
  Box, Flex, Heading, Text, Table, Badge, Button,
  HStack, VStack, NativeSelect, Checkbox, IconButton
} from '@chakra-ui/react'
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
import MonteCarloAnalysis from '../components/MonteCarloAnalysis'
import WeekHourPerformance from '../components/charts/WeekHourPerformance'
import Card from '../components/ui/Card'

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

function getBadgeColor(level) {
  if (level === 'critical') return 'red'
  if (level === 'warning') return 'yellow'
  return 'green'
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
  const TH = useMemo(() => getAlertThresholds(), [])
  
  // candidateTrades: All trades matching global filters (Date, Symbol), ignoring selection.
  // Used to populate the table with ALL available strategies.
  const candidateTrades = useMemo(() => selectFilteredTrades(trades, filters, []), [trades, filters])

  // selectedTrades: Trades matching global filters AND selected strategies.
  // Used for charts/simulators to show specific analysis of selection.
  const selectedTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  const stats = useMemo(() => computeStats(candidateTrades), [candidateTrades])

  const byStrategyTrades = useMemo(() => {
    const map = new Map()
    for (const t of candidateTrades) {
      const k = t.strategy || 'Unknown'
      const arr = map.get(k) || []
      arr.push(t)
      map.set(k, arr)
    }
    return map
  }, [candidateTrades])

  const withScores = useMemo(() => stats.map(s => {
    const arr = byStrategyTrades.get(s.strategy) || []
    const extra = computeScore(s, arr, TH)
    return { ...s, ...extra }
  }), [stats, byStrategyTrades, TH])

  const [sortBy, setSortBy] = useState('score')
  const [severityTabs, setSeverityTabs] = useState(['all'])
  const [groupByStatus, setGroupByStatus] = useState(false)
  const [detail, setDetail] = useState(null)
  const [showSegmentation, setShowSegmentation] = useState(false)

  const sorted = useMemo(() => {
    const arr = [...withScores]
    if (sortBy === 'pf') return arr.sort((a,b)=> (Number.isFinite(b.profitFactor) ? b.profitFactor : -Infinity) - (Number.isFinite(a.profitFactor) ? a.profitFactor : -Infinity))
    if (sortBy === 'wr') return arr.sort((a,b)=> (b.winRate - a.winRate))
    if (sortBy === 'exp') return arr.sort((a,b)=> (b.expectancy - a.expectancy))
    if (sortBy === 'sqn') return arr.sort((a,b)=> (b.sqn - a.sqn))
    return arr.sort((a,b)=> (b.score - a.score))
  }, [withScores, sortBy])

  const filteredByTab = useMemo(() => {
    // If grouped by status, we strictly filter to show only the selected groups
    if (groupByStatus) {
      if (severityTabs.includes('all')) return sorted
      return sorted.filter(s => severityTabs.includes(s.maxLevel))
    }
    // If list view (not grouped), we show ALL items to allow context/comparison,
    // and we will dim the unselected ones in the render.
    return sorted
  }, [sorted, severityTabs, groupByStatus])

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

  function toggle(strategy) {
    const set = new Set(selectedStrategies || [])
    if (set.has(strategy)) set.delete(strategy)
    else set.add(strategy)
    setSelectedStrategies(Array.from(set))
  }

  const renderTable = (rows) => (
    <Box overflowX="auto">
      <Table.Root size="sm" variant="outline" interactive>
        <Table.Header>
          <Table.Row bg="gray.900">
            <Table.ColumnHeader color="gray.400">Sel</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400">Estrategia</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>Score</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>SQN</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>Kelly %</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>PF</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>WR</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>Expectancy</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>Calmar</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>Sharpe</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>Sortino</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" numeric>Ulcer Index</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400">Severidad</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400">Detalle</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map(s => {
            const isSelected = severityTabs.includes('all') || severityTabs.includes(s.maxLevel)
            const isDimmed = !groupByStatus && !isSelected
            return (
              <Table.Row 
                key={s.strategy} 
                bg={selectedStrategies.includes(s.strategy) ? 'whiteAlpha.100' : undefined} 
                _hover={{ bg: 'whiteAlpha.200' }}
                opacity={isDimmed ? 0.4 : 1}
                filter={isDimmed ? 'grayscale(50%)' : undefined}
                transition="all 0.2s"
              >
                <Table.Cell>
                   <Checkbox.Root checked={selectedStrategies.includes(s.strategy)} onCheckedChange={()=>toggle(s.strategy)}>
                     <Checkbox.HiddenInput />
                     <Checkbox.Control />
                   </Checkbox.Root>
                </Table.Cell>
                <Table.Cell fontWeight="medium">{s.strategy}</Table.Cell>
                <Table.Cell numeric>{s.score.toFixed(2)}</Table.Cell>
                <Table.Cell numeric>{Number.isFinite(s.profitFactor) ? s.profitFactor.toFixed(2) : '∞'}</Table.Cell>
                <Table.Cell numeric>{(s.winRate * 100).toFixed(1)}%</Table.Cell>
                <Table.Cell numeric color={s.expectancy >= 0 ? 'green.400' : 'red.400'}>{s.expectancy.toFixed(2)}</Table.Cell>
                <Table.Cell numeric>{Number.isFinite(s.calmarRatio) ? s.calmarRatio.toFixed(2) : '∞'}</Table.Cell>
                <Table.Cell numeric>{Number.isFinite(s.sharpeLike) ? s.sharpeLike.toFixed(2) : '∞'}</Table.Cell>
                <Table.Cell numeric>{Number.isFinite(s.sortinoLike) ? s.sortinoLike.toFixed(2) : '∞'}</Table.Cell>
                <Table.Cell numeric>{(s.ulcerIndexPct || 0).toFixed(2)}%</Table.Cell>
                <Table.Cell>
                  <HStack gap={1}>
                    <Badge colorScheme={getBadgeColor(s.maxLevel)}>{s.maxLevel}</Badge>
                    <TooltipIcon text={dominantGatingReason(s, byStrategyTrades.get(s.strategy) || [], TH)} />
                  </HStack>
                </Table.Cell>
                <Table.Cell>
                  <Button size="xs" variant="ghost" onClick={()=>setDetail({ strategy: s.strategy, stats: s })}>Ver</Button>
                </Table.Cell>
              </Table.Row>
            )
          })}
        </Table.Body>
      </Table.Root>
    </Box>
  )

  return (
    <Box p={6}>
      <Flex direction="column" gap={6} mb={8}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
            <Heading size="lg" color="white">Selección de Estrategias</Heading>
        </Flex>
        <FilterBar />
      </Flex>

      <VStack gap={6} align="stretch">
        <ThresholdEditor />

        <Card title="Ranking de Estrategias">
           <Flex justify="space-between" align="center" mb={6} gap={4} wrap="wrap">
              <HStack gap={6} wrap="wrap">
                 <HStack gap={2}>
                    <Text fontSize="sm" color="gray.400">Ordenar por:</Text>
                    <NativeSelect.Root size="sm" width="140px">
                       <NativeSelect.Field value={sortBy} onChange={(e)=>setSortBy(e.currentTarget.value)} bg="gray.900" borderColor="gray.700">
                          <option value="score">Score</option>
                          <option value="pf">Profit Factor</option>
                          <option value="wr">Win Rate</option>
                          <option value="exp">Expectancy</option>
                       </NativeSelect.Field>
                       <NativeSelect.Indicator />
                    </NativeSelect.Root>
                 </HStack>

                 <HStack gap={2}>
                    <Text fontSize="sm" color="gray.400">Severidad:</Text>
                    <HStack gap={1}>
                       {['all','critical','warning','ok'].map(tab => (
                          <Button
                             key={tab}
                             size="xs"
                             variant={severityTabs.includes(tab) ? 'solid' : 'outline'}
                             colorScheme={severityTabs.includes(tab) ? 'blue' : 'gray'}
                             onClick={() => toggleSeverity(tab)}
                          >
                             {tab === 'all' ? 'Todas' : tab === 'critical' ? 'Críticas' : tab === 'warning' ? 'Advertencias' : 'OK'}
                          </Button>
                       ))}
                    </HStack>
                 </HStack>
              </HStack>

              <Checkbox.Root checked={groupByStatus} onCheckedChange={(e) => setGroupByStatus(e.checked === true)}>
                 <Checkbox.HiddenInput />
                 <Checkbox.Control />
                 <Checkbox.Label fontSize="sm" color="gray.300">Agrupar por estado</Checkbox.Label>
              </Checkbox.Root>
           </Flex>

           {!groupByStatus && renderTable(filteredByTab)}
           
           {groupByStatus && (
            <VStack gap={6} align="stretch">
              {(severityTabs.includes('all') ? ['critical','warning','ok'] : ['critical','warning','ok'].filter(l => severityTabs.includes(l))).map(level => {
                const rows = sorted.filter(s => s.maxLevel === level)
                if (!rows.length) return null
                const titleMap = { critical: 'Críticas', warning: 'Advertencias', ok: 'OK' }
                return (
                  <Box key={level}>
                    <Heading size="sm" mb={3} color={getBadgeColor(level) + '.400'}>{titleMap[level]} ({rows.length})</Heading>
                    {renderTable(rows)}
                  </Box>
                )
              })}
            </VStack>
           )}
           
           <Text fontSize="xs" color="gray.500" mt={4}>
             El score combina PF, WR, recuperación, estabilidad y expectancy, penalizado por drawdown relativo. Usa los umbrales para ajustar sensibilidad.
           </Text>
        </Card>

        <LiveOpsSimulator trades={selectedTrades} selectedStrategies={selectedStrategies} />
        
        <MonteCarloAnalysis trades={selectedTrades} />

        <Card title="Segmentación">
          <Flex align="center" mb={4}>
             <Checkbox.Root checked={showSegmentation} onCheckedChange={(e) => setShowSegmentation(e.checked === true)}>
                 <Checkbox.HiddenInput />
                 <Checkbox.Control />
                 <Checkbox.Label fontSize="sm" color="gray.300">Mostrar segmentación por día/hora</Checkbox.Label>
             </Checkbox.Root>
          </Flex>
          {showSegmentation && (
            <WeekHourPerformance trades={selectedTrades} selectedStrategies={selectedStrategies} />
          )}
        </Card>

        <Card title="Segmentación por Régimen">
          <RegimeSegmentation trades={selectedTrades} selectedStrategies={selectedStrategies} />
        </Card>
      </VStack>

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
