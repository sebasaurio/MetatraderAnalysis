import React, { useMemo, useState } from 'react'
import {
  Box, Flex, Heading, Text, Table, Badge, Button,
  HStack, VStack, Checkbox, SimpleGrid, Input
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
import {
  EChartsWeekHourPerformance,
  EChartsCorrelationMatrix,
  EChartsCalendarHeatmap,
  EChartsStrategyScatter,
  EChartsStrategyRadar,
  EChartsEquityRaceChart,
  EChartsReturnsHistogram
} from '../components/charts'
import Card from '../components/ui/Card'
import WeightEditor, { DEFAULT_WEIGHTS } from '../components/WeightEditor'
import Sparkline from '../components/ui/Sparkline'
import PortfolioOverview from '../components/PortfolioOverview'
import PortfolioOptimizer from '../components/PortfolioOptimizer'
import StrategyComparisonModal from '../components/StrategyComparisonModal'
import DetailedReportModal from '../components/DetailedReportModal'
import { calculatePearsonCorrelation } from '../workers/analysis/utils/math'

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

function computeScore(s, strategyTrades, TH, weights) {
  const wrPct = (s.winRate || 0) * 100
  const pf = s.profitFactor
  const ddLevel = assessDrawdown(s.maxDdAbs, strategyTrades, TH)
  const wrLevel = assessWinRate(s.winRate, TH)
  const pfLevel = assessProfitFactor(pf, TH)
  
  const medAbs = median(strategyTrades.map(t => Math.abs(Number(t.netProfit || 0)))) || 1
  const ddMultiple = s.maxDdAbs > 0 ? (s.maxDdAbs / medAbs) : 0

  // Scores individuales normalizados aprox a 3
  const pfScore = Number.isFinite(pf) ? Math.min(pf / TH.profitFactor.warning, 3) : 2.5
  const wrScore = Math.min(wrPct / TH.winRatePct.warning, 3)
  const recoveryScore = Number.isFinite(s.recoveryFactor) ? Math.min(s.recoveryFactor / 2, 3) : 2
  const expectancyScore = Math.max(0, s.expectancy) / medAbs
  const stabilityScore = 1 / (1 + (s.ulcerIndexPct || 0) / 10)
  const sqnScore = Math.min((s.sqn || 0) / 2, 3) // SQN 2.0 = 100% score aprox

  const w = weights || DEFAULT_WEIGHTS
  const totalW = Object.values(w).reduce((a, b) => a + b, 0) || 1

  const weightedSum = (
    (w.pf * pfScore) +
    (w.wr * wrScore) +
    (w.recovery * recoveryScore) +
    (w.expectancy * expectancyScore) +
    (w.stability * stabilityScore) +
    (w.sqn * sqnScore)
  )

  const ddPenalty = 1 / (1 + ddMultiple)
  
  return (weightedSum / totalW) * 33 * ddPenalty
}

export default function Selection() {
  const { trades, filters, selectedStrategies, setSelectedStrategies } = useStore()
  const [thresholds, setThresholds] = useState(getAlertThresholds())
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS)
  const [portfolioWeights, setPortfolioWeights] = useState({})
  const [showConfig, setShowConfig] = useState(false)
  const [showComparison, setShowComparison] = useState(false)
  const [showDetailedReport, setShowDetailedReport] = useState(false)
  const [showSegmentation, setShowSegmentation] = useState(false)
  
  // Gating State
  const [gating, setGating] = useState({
    minTrades: 0,
    minProfitFactor: 0,
    maxDrawdown: 0 // 0 means no limit
  })

  const allStrategiesTrades = useMemo(() => selectFilteredTrades(trades, filters, []), [trades, filters])
  const selectedTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  const weightedTrades = useMemo(() => {
    if (selectedStrategies.length === 0) return []
    const defaultW = 1 / selectedStrategies.length
    return selectedTrades.map(t => {
        const w = portfolioWeights[t.strategy] !== undefined ? portfolioWeights[t.strategy] : defaultW
        return { ...t, netProfit: (t.netProfit || 0) * w }
    })
  }, [selectedTrades, portfolioWeights, selectedStrategies])

  const stats = useMemo(() => computeStats(allStrategiesTrades), [allStrategiesTrades])

  const selectedStats = useMemo(() => {
    return selectedStrategies.map(name => {
        const s = stats.find(st => st.strategy === name)
        // Add trades for comparison modal if needed
        if (s) {
             const t = allStrategiesTrades.filter(tr => tr.strategy === name)
             return { ...s, trades: t, name: s.strategy }
        }
        return s
    }).filter(Boolean)
  }, [selectedStrategies, stats, allStrategiesTrades])
  
  // Pre-calculate Daily Returns for Correlation
  const { dailyReturnsMap, allDates } = useMemo(() => {
    const map = new Map()
    const dates = new Set()
    
    allStrategiesTrades.forEach(t => {
        const d = new Date(t.closeTime || t.openTime).toISOString().split('T')[0]
        dates.add(d)
        if (!map.has(t.strategy)) map.set(t.strategy, new Map())
        const stratMap = map.get(t.strategy)
        stratMap.set(d, (stratMap.get(d) || 0) + (t.netProfit || 0))
    })
    
    return { 
        dailyReturnsMap: map, 
        allDates: Array.from(dates).sort() 
    }
  }, [allStrategiesTrades])

  // Compute Analysis
  const strategyAnalysis = useMemo(() => {
    // 1. Filter by Gating
    let candidates = stats.filter(s => {
        if (s.total < gating.minTrades) return false
        if (s.profitFactor < gating.minProfitFactor) return false
        if (gating.maxDrawdown > 0 && s.maxDdAbs > gating.maxDrawdown) return false
        return true
    })

    // 2. Compute Scores & Metrics
    return candidates.map(s => {
       const strTrades = allStrategiesTrades.filter(t => t.strategy === s.strategy)
       
       // Sparkline Data (Cumulative Profit normalized points)
       // We'll take ~50 points max for performance
       const equityCurve = []
       let cum = 0
       strTrades.sort((a,b) => new Date(a.closeTime) - new Date(b.closeTime))
       strTrades.forEach(t => {
           cum += t.netProfit
           equityCurve.push(cum)
       })
       // Downsample for sparkline if too large
       const sparklineData = equityCurve.length > 50 
         ? equityCurve.filter((_, i) => i % Math.ceil(equityCurve.length / 50) === 0)
         : equityCurve

       const score = computeScore(s, strTrades, thresholds, weights)
       
       const pfLevel = assessProfitFactor(s.profitFactor, thresholds)
       const wrLevel = assessWinRate(s.winRate, thresholds)
       const ddLevel = assessDrawdown(s.maxDdAbs, strTrades, thresholds)
       
       // Correlation vs Selection
       let avgCorr = null
       if (selectedStrategies.length > 0) {
           const vecA = allDates.map(d => dailyReturnsMap.get(s.strategy)?.get(d) || 0)
           let sumC = 0
           let countC = 0
           selectedStrategies.forEach(sel => {
               if (sel === s.strategy) return // Don't correlate with self in this metric (optional)
               const vecB = allDates.map(d => dailyReturnsMap.get(sel)?.get(d) || 0)
               sumC += calculatePearsonCorrelation(vecA, vecB)
               countC++
           })
           if (countC > 0) avgCorr = sumC / countC
       }

       return {
         ...s,
         score,
         pfLevel,
         wrLevel,
         ddLevel,
         sparklineData,
         avgCorr
       }
    }).sort((a,b) => b.score - a.score)
  }, [stats, allStrategiesTrades, thresholds, weights, gating, selectedStrategies, dailyReturnsMap, allDates])

  const handleToggle = (strategy) => {
    if (selectedStrategies.includes(strategy)) {
      setSelectedStrategies(selectedStrategies.filter(s => s !== strategy))
    } else {
      setSelectedStrategies([...selectedStrategies, strategy])
    }
  }

  const selectTop = (n) => {
    const top = strategyAnalysis.slice(0, n).map(s => s.strategy)
    setSelectedStrategies(top)
  }

  return (
    <Box p={6}>
      <Flex direction="column" gap={4} mb={6}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
            <HStack>
                <Badge fontSize="lg" colorScheme="blue" px={3} py={1} borderRadius="md">
                    Seleccionadas: {selectedStrategies.length}
                </Badge>
                {selectedStrategies.length === 2 && (
                    <Button size="sm" colorScheme="purple" variant="outline" onClick={() => setShowComparison(true)}>
                        Comparar (2)
                    </Button>
                )}
                {selectedStrategies.length > 0 && (
                    <Button size="sm" variant="ghost" onClick={() => setShowDetailedReport(true)}>
                        Ver Reporte Detallado
                    </Button>
                )}
            </HStack>
            
            <HStack>
                <Button 
                    size="sm" 
                    variant={showSegmentation ? 'solid' : 'outline'} 
                    colorScheme={showSegmentation ? 'blue' : 'gray'}
                    onClick={() => setShowSegmentation(!showSegmentation)}
                >
                    {showSegmentation ? 'Ocultar Análisis Avanzado' : 'Mostrar Análisis Avanzado'}
                </Button>
                <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={() => setShowConfig(!showConfig)}
                >
                    Configurar Filtros
                </Button>
            </HStack>
        </Flex>
        <FilterBar />
        
        {/* Hard Gating Bar */}
        <Card>
            <Flex gap={6} align="end" wrap="wrap">
                <Box>
                    <Text fontSize="xs" mb={1} color="gray.400">Mínimo Trades</Text>
                    <Input 
                        size="sm" 
                        type="number" 
                        w="100px"
                        value={gating.minTrades} 
                        onChange={e => setGating({...gating, minTrades: Number(e.target.value)})} 
                    />
                </Box>
                <Box>
                    <Text fontSize="xs" mb={1} color="gray.400">Min Profit Factor</Text>
                    <Input 
                        size="sm" 
                        type="number" 
                        step="0.1"
                        w="100px"
                        value={gating.minProfitFactor} 
                        onChange={e => setGating({...gating, minProfitFactor: Number(e.target.value)})} 
                    />
                </Box>
                <Box>
                    <Text fontSize="xs" mb={1} color="gray.400">Max Drawdown ($)</Text>
                    <Input 
                        size="sm" 
                        type="number" 
                        placeholder="Sin Límite"
                        w="120px"
                        value={gating.maxDrawdown === 0 ? '' : gating.maxDrawdown} 
                        onChange={e => setGating({...gating, maxDrawdown: Number(e.target.value)})} 
                    />
                </Box>
                <Box pb={1}>
                    <Text fontSize="xs" color="gray.500">
                        Mostrando {strategyAnalysis.length} de {stats.length} estrategias
                    </Text>
                </Box>
            </Flex>
        </Card>
      </Flex>

      {/* Portfolio Overview - Phase 2 & 3 */}
      {selectedStrategies.length > 0 && (
        <>
            <PortfolioOptimizer 
                selectedStrategies={selectedStrategies} 
                weights={portfolioWeights} 
                setWeights={setPortfolioWeights} 
            />
            <Box mt={6}>
                <PortfolioOverview trades={weightedTrades} />
            </Box>
        </>
      )}

      {showConfig && (
        <SimpleGrid columns={{base: 1, lg: 2}} spacing={6} mb={8}>
            <Card title="Umbrales de Alerta (Visual)">
                <ThresholdEditor thresholds={thresholds} onChange={setThresholds} />
            </Card>
            <Card title="Pesos del Score">
                <WeightEditor weights={weights} onChange={setWeights} />
            </Card>
        </SimpleGrid>
      )}
      
      {showSegmentation && (
        <VStack spacing={8} mb={8} align="stretch">
            <RegimeSegmentation trades={weightedTrades} />
            
            <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
                <Card title="Correlación entre Estrategias (Seleccionadas)">
                     <EChartsCorrelationMatrix trades={selectedTrades} selectedStrategies={selectedStrategies} />
                </Card>
                <Card title="Mapa de Calor (Retornos Diarios)">
                     <EChartsCalendarHeatmap trades={weightedTrades} />
                </Card>
            </SimpleGrid>

            <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
                <Card title="Dispersión Riesgo/Retorno">
                    <EChartsStrategyScatter stats={strategyAnalysis} selectedStrategies={selectedStrategies} />
                </Card>
                <Card title="Radar de Métricas">
                    <EChartsStrategyRadar stats={strategyAnalysis} selectedStrategies={selectedStrategies} />
                </Card>
            </SimpleGrid>

            <Card title="Carrera de Equidad (Top 10)">
                <EChartsEquityRaceChart trades={allStrategiesTrades} selectedStrategies={selectedStrategies} />
            </Card>

            <StrategyGatingDetails 
                strategies={strategyAnalysis} 
                thresholds={thresholds}
                selectedStrategies={selectedStrategies}
            />

            <LiveOpsSimulator trades={weightedTrades} />
            
            <MonteCarloAnalysis trades={weightedTrades} />
        </VStack>
      )}

      <Card title="Ranking de Estrategias (Score Compuesto)">
        <Table.Root size="sm" variant="simple">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader color="gray.400">Sel</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400">Estrategia</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400">Curva</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Score</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Corr. Sel</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Profit Factor</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Win Rate</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Max DD ($)</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Net Profit</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Trades</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {strategyAnalysis.map((s) => (
              <Table.Row key={s.strategy} bg={selectedStrategies.includes(s.strategy) ? 'whiteAlpha.100' : 'transparent'}>
                <Table.Cell>
                  <Checkbox.Root 
                    checked={selectedStrategies.includes(s.strategy)}
                    onCheckedChange={() => handleToggle(s.strategy)}
                  >
                    <Checkbox.HiddenInput />
                    <Checkbox.Control>
                        <Checkbox.Indicator />
                    </Checkbox.Control>
                  </Checkbox.Root>
                </Table.Cell>
                <Table.Cell fontWeight="bold">
                    {s.strategy}
                </Table.Cell>
                <Table.Cell>
                    <Sparkline data={s.sparklineData} width={80} height={25} />
                </Table.Cell>
                <Table.Cell isNumeric fontWeight="bold" color="blue.300">
                    {s.score.toFixed(1)}
                </Table.Cell>
                <Table.Cell isNumeric>
                    {s.avgCorr !== null ? (
                        <Badge 
                            colorScheme={s.avgCorr > 0.7 ? 'red' : s.avgCorr < 0.3 ? 'green' : 'yellow'}
                            variant="subtle"
                        >
                            {s.avgCorr.toFixed(2)}
                        </Badge>
                    ) : '-'}
                </Table.Cell>
                <Table.Cell isNumeric>
                    <HStack justify="end">
                        <Text>{s.profitFactor.toFixed(2)}</Text>
                        <TooltipIcon level={s.pfLevel} />
                    </HStack>
                </Table.Cell>
                <Table.Cell isNumeric>
                    <HStack justify="end">
                        <Text>{(s.winRate * 100).toFixed(1)}%</Text>
                        <TooltipIcon level={s.wrLevel} />
                    </HStack>
                </Table.Cell>
                <Table.Cell isNumeric>
                    <HStack justify="end">
                        <Text>${s.maxDdAbs.toFixed(0)}</Text>
                        <TooltipIcon level={s.ddLevel} />
                    </HStack>
                </Table.Cell>
                <Table.Cell isNumeric color={s.totalNet >= 0 ? 'green.300' : 'red.300'}>
                    ${s.totalNet.toFixed(0)}
                </Table.Cell>
                <Table.Cell isNumeric>{s.total}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
        <HStack mt={4} spacing={4}>
            <Button size="sm" onClick={() => selectTop(3)}>Seleccionar Top 3</Button>
            <Button size="sm" onClick={() => selectTop(5)}>Seleccionar Top 5</Button>
            <Button size="sm" variant="outline" onClick={() => setSelectedStrategies([])}>Limpiar Selección</Button>
        </HStack>
      </Card>
      
      {showSegmentation && (
          <Box mt={8}>
            <Card title="Performance por Hora y Día (Seleccionadas)">
                <EChartsWeekHourPerformance trades={selectedTrades} selectedStrategies={selectedStrategies} />
            </Card>
          </Box>
      )}

      {showSegmentation && (
          <Box mt={8}>
            <Card title="Distribución de Retornos (Seleccionadas)">
                <EChartsReturnsHistogram trades={selectedTrades} selectedStrategies={selectedStrategies} />
            </Card>
          </Box>
      )}

      {/* Modals */}
      <StrategyComparisonModal 
        isOpen={showComparison} 
        onClose={() => setShowComparison(false)} 
        strategyA={selectedStats[0]} 
        strategyB={selectedStats[1]} 
      />
      
      <DetailedReportModal
        isOpen={showDetailedReport}
        onClose={() => setShowDetailedReport(false)}
        strategies={selectedStats}
      />
    </Box>
  )
}
