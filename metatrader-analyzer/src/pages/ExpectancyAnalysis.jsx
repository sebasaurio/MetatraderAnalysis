import React, { useMemo, useState, useEffect, useRef } from 'react'
import { Box, Flex, Text, SimpleGrid, VStack, HStack, Stack, Badge, Slider, Input, Table, Spinner } from '@chakra-ui/react'
import Card from '../components/ui/Card'
import { useStore } from '../store/useStore'
import { selectFilteredTrades } from '../features/trades/selectors'
import { computeStats } from '../features/strategy/selectors'
import { formatCurrency } from '../shared/config/format'
import { COLORS } from '../shared/constants/colors'
import FilterBar from '../components/FilterBar'
import EChartsProbabilityConeChart from '../components/charts/EChartsProbabilityConeChart'
import EChartsStreakDistributionChart from '../components/charts/EChartsStreakDistributionChart'
import EChartsRMultipleChart from '../components/charts/EChartsRMultipleChart'
import MonteCarloAnalysis from '../components/MonteCarloAnalysis'
import EChartsExpectancyBreakdown from '../components/charts/EChartsExpectancyBreakdown'
import EChartsExpectancyMatrix from '../components/charts/EChartsExpectancyMatrix'
import KellyCriterion from '../components/charts/KellyCriterion'
import EChartsCorrelationMatrix from '../components/charts/EChartsCorrelationMatrix'
import EChartsCalendarHeatmap from '../components/charts/EChartsCalendarHeatmap'
import RiskOfRuinSimulator from '../components/charts/RiskOfRuinSimulator'
import OutlierAnalysis from '../components/charts/OutlierAnalysis'
import StabilityAnalysis from '../components/charts/StabilityAnalysis'
import EChartsStagnationAnalysis from '../components/charts/EChartsStagnationAnalysis'
import RobustnessMetrics from '../components/charts/RobustnessMetrics'
import ScenarioSimulator from '../components/charts/ScenarioSimulator'
import EChartsExpectancyFrequencyScatter from '../components/charts/EChartsExpectancyFrequencyScatter'
import EChartsExpectancyRanking from '../components/charts/EChartsExpectancyRanking'
import EChartsRollingPortfolioExpectancy from '../components/charts/EChartsRollingPortfolioExpectancy'
import ConfidenceIntervalCard from '../components/ConfidenceIntervalCard'
import EChartsDrawdownDeepDive from '../components/charts/EChartsDrawdownDeepDive'
import EChartsTradingSessionAnalysis from '../components/charts/EChartsTradingSessionAnalysis'

export default function ExpectancyAnalysis() {
  const { trades, filters, selectedStrategies, setSelectedStrategies } = useStore()
  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])
  
  // Worker Ref
  const workerRef = useRef(null)
  const [advancedStats, setAdvancedStats] = useState(null)
  const [isWorkerLoading, setIsWorkerLoading] = useState(false)

  // Initialize Worker
  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/analysis.worker.js', import.meta.url), { type: 'module' })
    
    workerRef.current.onmessage = (e) => {
        const { type, result, success } = e.data
        if (type === 'ADVANCED_EXPECTANCY_RESULT' && success) {
            setAdvancedStats(result)
            setIsWorkerLoading(false)
        }
    }

    return () => workerRef.current.terminate()
  }, [])

  // Trigger Worker Calculation
  useEffect(() => {
    if (filteredTrades.length > 0 && workerRef.current) {
        setIsWorkerLoading(true)
        workerRef.current.postMessage({
            type: 'RUN_ADVANCED_EXPECTANCY',
            payload: {
                trades: filteredTrades,
                iterations: 2000
            }
        })
    }
  }, [filteredTrades])

  // We compute stats for ALL strategies to allow selection, regardless of current global filter if needed, 
  // but usually we want to analyze what's in the current view. 
  // However, for "Portfolio Builder" we might want to see all available strategies.
  // Let's use the filtered trades but grouped by strategy.
  const stats = useMemo(() => computeStats(filteredTrades), [filteredTrades])

  // State for the portfolio builder section
  const [portfolioSelection, setPortfolioSelection] = useState(new Set(selectedStrategies))
  
  // State for What-If Analysis
  const [extraSlippage, setExtraSlippage] = useState(0)
  const [extraCommission, setExtraCommission] = useState(0)

  // Update portfolio selection when global selection changes
  useMemo(() => {
    if (selectedStrategies.length > 0) {
        setPortfolioSelection(new Set(selectedStrategies))
    }
  }, [selectedStrategies])

  const toggleStrategy = (strategy) => {
    const newSet = new Set(portfolioSelection)
    if (newSet.has(strategy)) {
      newSet.delete(strategy)
    } else {
      newSet.add(strategy)
    }
    setPortfolioSelection(newSet)
  }

  // --- Portfolio Calculations ---
  const portfolioStats = useMemo(() => {
    // Filter trades based on portfolio selection
    const selectedList = Array.from(portfolioSelection)
    if (selectedList.length === 0) return null

    const portfolioTrades = filteredTrades.filter(t => portfolioSelection.has(t.strategy))
    
    // Calculate aggregate metrics
    const totalTrades = portfolioTrades.length
    const totalNet = portfolioTrades.reduce((acc, t) => acc + (t.netProfit || 0), 0)
    const expectancy = totalTrades > 0 ? totalNet / totalTrades : 0
    
    // Calculate Win Rate & Profit Factor
    const wins = portfolioTrades.filter(t => (t.netProfit || 0) > 0)
    const losses = portfolioTrades.filter(t => (t.netProfit || 0) < 0)
    const winRate = totalTrades > 0 ? wins.length / totalTrades : 0
    const sumWins = wins.reduce((acc, t) => acc + (t.netProfit || 0), 0)
    const sumLosses = Math.abs(losses.reduce((acc, t) => acc + (t.netProfit || 0), 0))
    const profitFactor = sumLosses > 0 ? sumWins / sumLosses : Infinity

    const avgWin = wins.length > 0 ? sumWins / wins.length : 0
    const avgLoss = losses.length > 0 ? sumLosses / losses.length : 0
    const riskRewardRatio = avgLoss > 0 ? avgWin / avgLoss : 0

    // Calculate streaks
    // Sort by close time for accurate streak calculation
    const timeSortedTrades = [...portfolioTrades].sort((a, b) => {
      const ta = a.closeTime ? new Date(a.closeTime).getTime() : 0
      const tb = b.closeTime ? new Date(b.closeTime).getTime() : 0
      return ta - tb
    })
    let currentWinStreak = 0
    let currentLossStreak = 0
    let maxWinStreak = 0
    let maxLossStreak = 0

    // Calculate streaks
    for (const t of timeSortedTrades) {
        const pnl = t.netProfit || 0
        if (pnl > 0) {
            currentWinStreak++
            currentLossStreak = 0
            if (currentWinStreak > maxWinStreak) maxWinStreak = currentWinStreak
        } else if (pnl < 0) {
            currentLossStreak++
            currentWinStreak = 0
            if (currentLossStreak > maxLossStreak) maxLossStreak = currentLossStreak
        }
    }

    // Calculate Drawdown (simplified for quick view)
    let peak = 0
    let currentEquity = 0
    let maxDd = 0
    for (const t of timeSortedTrades) {
        currentEquity += (t.netProfit || 0)
        if (currentEquity > peak) peak = currentEquity
        const dd = peak - currentEquity
        if (dd > maxDd) maxDd = dd
    }

    const recoveryFactor = maxDd > 0 ? totalNet / maxDd : totalNet > 0 ? 100 : 0

    // Calculate SQN (System Quality Number)
    // SQN = (Expectancy / StdDev) * sqrt(N)
    let sqn = 0
    let stdDev = 0
    let kellyPct = 0

    if (totalTrades > 0) {
        const profits = portfolioTrades.map(t => t.netProfit || 0)
        const variance = profits.reduce((sum, p) => sum + Math.pow(p - expectancy, 2), 0) / totalTrades
        stdDev = Math.sqrt(variance)
        if (stdDev > 0) {
            sqn = (expectancy / stdDev) * Math.sqrt(totalTrades)
        }

        // Calculate Kelly Criterion
        // K% = W - (1-W)/R
        // Where W = Win Probability, R = Win/Loss Ratio (Avg Win / Avg Loss)
        const avgWin = wins.length > 0 ? sumWins / wins.length : 0
        const avgLoss = losses.length > 0 ? sumLosses / losses.length : 0 // sumLosses is absolute
        
        if (avgLoss > 0) {
            const R = avgWin / avgLoss
            kellyPct = winRate - ((1 - winRate) / R)
        }
    }

    return {
      count: selectedList.length,
      totalTrades,
      expectancy,
      totalNet,
      winRate,
      profitFactor,
      maxDd,
      sqn,
      stdDev,
      kellyPct,
      maxWinStreak,
      maxLossStreak,
      sortedTrades: timeSortedTrades,
      riskRewardRatio,
      avgWin,
      avgLoss,
      recoveryFactor
    }
  }, [portfolioSelection, filteredTrades])

  // --- Rolling Expectancy Data ---
  const rollingData = useMemo(() => {
    if (!portfolioStats || !portfolioStats.sortedTrades || portfolioStats.totalTrades < 50) return []
    
    const trades = portfolioStats.sortedTrades
    const windowSize = 50
    const data = []

    for (let i = windowSize; i <= trades.length; i++) {
        const windowTrades = trades.slice(i - windowSize, i)
        const windowNet = windowTrades.reduce((acc, t) => acc + (t.netProfit || 0), 0)
        const windowExpectancy = windowNet / windowSize
        data.push({
            index: i,
            expectancy: windowExpectancy
        })
    }
    return data
  }, [portfolioStats])


  // --- What-If Stats ---
  const whatIfStats = useMemo(() => {
    // Filter trades based on portfolio selection
    const selectedList = Array.from(portfolioSelection)
    if (selectedList.length === 0) return null

    const portfolioTrades = filteredTrades.filter(t => portfolioSelection.has(t.strategy))
    
    // Apply What-If adjustments
    // We assume slippage and commission are per trade cost
    const adjustedTrades = portfolioTrades.map(t => {
        const adjustedNet = (t.netProfit || 0) - extraSlippage - extraCommission
        return { ...t, netProfit: adjustedNet }
    })
    
    // Calculate aggregate metrics for adjusted trades
    const totalTrades = adjustedTrades.length
    const totalNet = adjustedTrades.reduce((acc, t) => acc + t.netProfit, 0)
    const expectancy = totalTrades > 0 ? totalNet / totalTrades : 0
    
    // Calculate Win Rate & Profit Factor
    const wins = adjustedTrades.filter(t => t.netProfit > 0)
    const losses = adjustedTrades.filter(t => t.netProfit < 0)
    const sumWins = wins.reduce((acc, t) => acc + t.netProfit, 0)
    const sumLosses = Math.abs(losses.reduce((acc, t) => acc + t.netProfit, 0))
    const profitFactor = sumLosses > 0 ? sumWins / sumLosses : Infinity

    // Calculate SQN and CI
    let sqn = 0
    let stdDev = 0
    let ci95 = 0

    if (totalTrades > 0) {
        const profits = adjustedTrades.map(t => t.netProfit)
        const variance = profits.reduce((sum, p) => sum + Math.pow(p - expectancy, 2), 0) / totalTrades
        stdDev = Math.sqrt(variance)
        
        if (stdDev > 0) {
            sqn = (expectancy / stdDev) * Math.sqrt(totalTrades)
        }

        // Confidence Interval (95%)
        // Margin of Error = 1.96 * (stdDev / sqrt(N))
        const stdError = stdDev / Math.sqrt(totalTrades)
        ci95 = 1.96 * stdError
    }

    return {
      expectancy,
      ci95,
      stdDev,
      totalNet,
      profitFactor,
      sqn
    }
  }, [portfolioSelection, filteredTrades, extraSlippage, extraCommission])


  // --- Scatter Data (Expectancy vs Frequency) ---
  const scatterData = useMemo(() => {
    return stats.map(s => ({
      name: s.strategy,
      expectancy: s.expectancy,
      total: s.total,
      profitFactor: s.profitFactor,
      net: s.totalNet,
      winRate: s.winRate,
      selected: portfolioSelection.has(s.strategy)
    }))
  }, [stats, portfolioSelection])

  // --- Distribution Data ---
  const distributionData = useMemo(() => {
    // Histogram of expectancies
    const buckets = {}
    const bucketSize = 10 // Adjust based on data range?
    // Let's do simple bar chart of Expectancy per Strategy sorted
    return stats
      .map(s => ({
        strategy: s.strategy,
        expectancy: s.expectancy,
        selected: portfolioSelection.has(s.strategy)
      }))
      .sort((a, b) => b.expectancy - a.expectancy)
  }, [stats, portfolioSelection])

  return (
    <Box p={8} className="page-container">
      <div className="header-actions">
        <h1 className="page-title">Análisis de Esperanza Matemática</h1>
        <FilterBar />
      </div>

      <VStack spacing={24} align="stretch" pb={32}>

        {/* --- Advanced Expectancy (Worker Results) --- */}
        {isWorkerLoading ? (
            <Flex justify="center" align="center" minH="200px">
                <Spinner size="xl" color="blue.500" />
                <Text ml={4} color="gray.400">Calculando Intervalos de Confianza...</Text>
            </Flex>
        ) : advancedStats && (
            <SimpleGrid columns={{ base: 1, xl: 3 }} gap={2}>
                <Box gridColumn={{ base: "span 1", xl: "span 2" }}>
                    <ConfidenceIntervalCard 
                        expectancy={advancedStats.baseExpectancy}
                        ciLower={advancedStats.ci95Lower}
                        ciUpper={advancedStats.ci95Upper}
                        iterations={advancedStats.iterations}
                        robustExpectancy={advancedStats.robustExpectancy}
                    />
                </Box>
                <Card title="Calidad del Sistema (SQN & Kelly)">
                     <VStack spacing={6} align="stretch" justify="center" h="100%">
                        <Box textAlign="center">
                            <Text fontSize="sm" color="gray.400">System Quality Number (SQN)</Text>
                            <Text fontSize="4xl" fontWeight="bold" color={advancedStats.sqn >= 3 ? '#4ade80' : advancedStats.sqn >= 2 ? '#fbbf24' : '#f87171'}>
                                {advancedStats.sqn.toFixed(2)}
                            </Text>
                            <Badge colorScheme={advancedStats.sqn >= 3 ? 'green' : advancedStats.sqn >= 2 ? 'yellow' : 'red'}>
                                {advancedStats.sqn < 1.6 ? 'Pobre' : advancedStats.sqn < 3 ? 'Promedio' : 'Excelente'}
                            </Badge>
                        </Box>
                        <Box textAlign="center" borderTop="1px solid" borderColor="gray.700" pt={4}>
                            <Text fontSize="sm" color="gray.400">Criterio de Kelly (Teórico)</Text>
                            <Text fontSize="2xl" fontWeight="bold" color={advancedStats.kelly > 0 ? '#4ade80' : '#f87171'}>
                                {(advancedStats.kelly * 100).toFixed(2)}%
                            </Text>
                            <Text fontSize="xs" color="gray.500">Riesgo sugerido por trade (Agresivo)</Text>
                        </Box>
                     </VStack>
                </Card>
            </SimpleGrid>
        )}
        
        {/* --- Top Section: Scatter & Explanation --- */}
        <SimpleGrid columns={{ base: 1, xl: 2 }} gap={2}>
          <Card title="Esperanza vs Frecuencia" minH="450px">
            <EChartsExpectancyFrequencyScatter data={scatterData} />
            <Text fontSize="xs" color="gray.500" mt={4} textAlign="center">
              * Eje Y: Esperanza ($/trade) | Eje X: Cantidad de Trades | Tamaño Burbuja: Total trades.
              <br />
              Las estrategias en la zona superior derecha son las ideales (Alta esperanza, alta frecuencia).
            </Text>
          </Card>

          <Card title="Ranking de Esperanza por Estrategia" minH="450px">
            <EChartsExpectancyRanking data={distributionData} />
            <Text fontSize="xs" color="gray.500" mt={4} textAlign="center">
                Clasificación de estrategias por su Esperanza Matemática (Beneficio promedio neto por trade). 
                Prioriza las estrategias superiores (barras verdes) para maximizar el retorno por esfuerzo operativo.
            </Text>
          </Card>
        </SimpleGrid>

        {portfolioStats && (
            <Box mb={20}>
                <RobustnessMetrics trades={portfolioStats.sortedTrades} />
            </Box>
        )}

        {portfolioStats && (
            <SimpleGrid columns={{ base: 1, xl: 2 }} gap={2}>
              <Card title="Posición en Matriz de Esperanza">
                <EChartsExpectancyMatrix 
                  currentWinRate={portfolioStats.winRate} 
                  currentRR={portfolioStats.riskRewardRatio} 
                />
              </Card>
              <Card title="Gestión Monetaria (Kelly)">
                 <KellyCriterion 
                    winRate={portfolioStats.winRate}
                    riskRewardRatio={portfolioStats.riskRewardRatio}
                 />
              </Card>
            </SimpleGrid>
        )}

        {/* --- Probability Cone & Risk of Ruin --- */}
        {portfolioStats && portfolioStats.expectancy > 0 && (
            <SimpleGrid columns={{ base: 1, xl: 2 }} gap={2}>
                <Card title="Proyección de Cono de Probabilidad (Próximos 100 Trades)">
                    <EChartsProbabilityConeChart 
                        expectancy={portfolioStats.expectancy} 
                        stdDev={portfolioStats.stdDev} 
                        startBalance={0} 
                        numTrades={100}
                    />
                    <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
                        Proyección de equity basada en la Esperanza y Desviación Estándar actual. El cono muestra el rango probable de resultados (68% y 95% de confianza). 
                    </Text>
                </Card>
                <Card title="Simulador de Riesgo de Ruina">
                    <RiskOfRuinSimulator 
                        winRate={portfolioStats.winRate}
                        avgWin={portfolioStats.avgWin}
                        avgLoss={portfolioStats.avgLoss}
                    />
                </Card>
            </SimpleGrid>
        )}

        {/* --- Rolling Expectancy Chart --- */}
        {portfolioStats && portfolioStats.totalTrades >= 50 && (
            <EChartsRollingPortfolioExpectancy trades={portfolioStats.sortedTrades} windowSize={50} />
        )}

        {/* --- Advanced Distribution Analysis --- */}
        {portfolioStats && portfolioStats.totalTrades > 0 && (
            <>
                <SimpleGrid columns={{ base: 1, xl: 2 }} gap={2}>
                    <EChartsStreakDistributionChart trades={portfolioStats.sortedTrades} />
                    <EChartsRMultipleChart trades={portfolioStats.sortedTrades} />
                </SimpleGrid>
                
                <Card title="Mapa de Calor de Rendimiento (Pérdidas/Ganancias)">
                    <EChartsCalendarHeatmap trades={portfolioStats.sortedTrades} />
                </Card>
            </>
        )}

        {/* --- Scenario Simulator --- */}
        {portfolioStats && portfolioStats.totalTrades > 0 && (
            <Card title="Simulador de Escenarios Adversos">
                <ScenarioSimulator trades={portfolioStats.sortedTrades} />
            </Card>
        )}

        {/* --- Robustness Analysis (Monte Carlo & Outliers) --- */}
        {portfolioStats && portfolioStats.totalTrades > 0 && (
            <SimpleGrid columns={{ base: 1, xl: 2 }} gap={2}>
                <MonteCarloAnalysis trades={portfolioStats.sortedTrades} />
                <OutlierAnalysis trades={portfolioStats.sortedTrades} />
            </SimpleGrid>
        )}

        {/* --- Stability & Stagnation (Expert Tools) --- */}
        {portfolioStats && portfolioStats.totalTrades > 50 && (
            <SimpleGrid columns={{ base: 1, xl: 2 }} gap={2}>
                <StabilityAnalysis trades={portfolioStats.sortedTrades} />
                <EChartsStagnationAnalysis trades={portfolioStats.sortedTrades} />
            </SimpleGrid>
        )}

        {/* --- Expectancy Breakdown --- */}
        {portfolioStats && portfolioStats.totalTrades > 0 && (
            <EChartsExpectancyBreakdown trades={portfolioStats.sortedTrades} />
        )}

        {/* --- Advanced Analysis: Drawdown Deep Dive --- */}
        {portfolioStats && portfolioStats.totalTrades > 0 && (
            <EChartsDrawdownDeepDive trades={portfolioStats.sortedTrades} />
        )}

        {/* --- Advanced Analysis: Trading Sessions --- */}
        {portfolioStats && portfolioStats.totalTrades > 0 && (
            <EChartsTradingSessionAnalysis trades={portfolioStats.sortedTrades} />
        )}

        {/* --- Portfolio Builder Section --- */}
        <Card title="Simulador de Portafolio: Selección y Resultado Combinado">
            <SimpleGrid columns={{ base: 1, md: 3 }} gap={2}>
                {/* Selection List */}
                <Box gridColumn={{ base: "span 1", md: "span 2" }}>
                    <Text mb={4} fontSize="sm" color="gray.400">Selecciona las estrategias para ver su Esperanza combinada:</Text>
                    <SimpleGrid columns={{ base: 2, sm: 3, md: 4 }} spacing={3} gap={3} maxHeight="300px" overflowY="auto" css={{ '&::-webkit-scrollbar': { width: '4px' }, '&::-webkit-scrollbar-thumb': { background: '#333' } }}>
                        {stats.map(s => (
                            <Box
                                key={s.strategy}
                                as="button"
                                onClick={() => toggleStrategy(s.strategy)}
                                p={3}
                                borderRadius="lg"
                                bg={portfolioSelection.has(s.strategy) ? 'rgba(99,102,241,0.2)' : 'rgba(0,0,0,0.2)'}
                                border="1px solid"
                                borderColor={portfolioSelection.has(s.strategy) ? 'var(--accent)' : 'var(--border)'}
                                _hover={{ borderColor: 'var(--accent)', bg: portfolioSelection.has(s.strategy) ? 'rgba(99,102,241,0.3)' : 'rgba(99,102,241,0.1)' }}
                                transition="all 0.2s"
                                cursor="pointer"
                                display="flex"
                                flexDirection="column"
                                alignItems="stretch"
                                gap={2}
                            >
                                <Text fontSize="xs" isTruncated title={s.strategy} fontWeight={portfolioSelection.has(s.strategy) ? "bold" : "normal"} color={portfolioSelection.has(s.strategy) ? 'white' : 'gray.300'}>
                                    {s.strategy}
                                </Text>
                                <Badge colorScheme={s.expectancy > 0 ? 'green' : 'red'} fontSize="xx-small" alignSelf="flex-start">
                                    {formatCurrency(s.expectancy)}
                                </Badge>
                            </Box>
                        ))}
                    </SimpleGrid>

                    {portfolioSelection.size > 1 && portfolioStats && (
                        <Box mt={8} p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
                            <Text fontSize="md" fontWeight="bold" mb={4}>Correlación entre Estrategias Seleccionadas</Text>
                            <EChartsCorrelationMatrix 
                                trades={portfolioStats.sortedTrades} 
                                selectedStrategies={Array.from(portfolioSelection)} 
                            />
                            <Text fontSize="xs" color="gray.500" mt={2}>
                                * Valores cercanos a 1 indican que las estrategias ganan/pierden juntas (Riesgo alto). 
                                Valores cercanos a 0 o negativos son ideales para diversificación.
                            </Text>
                        </Box>
                    )}
                </Box>

                {/* Result Panel */}
                <Box bg="rgba(0,0,0,0.2)" p={6} borderRadius="xl" border="1px solid var(--border)">
                    <Text fontSize="lg" fontWeight="bold" mb={4} color="var(--accent)">Resultado Combinado</Text>
                    
                    {portfolioStats ? (
                        <VStack align="stretch" spacing={6}>
                            <Box>
                                <Flex justify="space-between" mb={2}>
                                    <Text color="gray.400">Estrategias</Text>
                                    <Text fontWeight="bold">{portfolioStats.count}</Text>
                                </Flex>
                                <Flex justify="space-between">
                                    <Text color="gray.400">Trades Totales</Text>
                                    <Text fontWeight="bold">{portfolioStats.totalTrades}</Text>
                                </Flex>
                            </Box>
                            
                            <Box h="1px" bg="var(--border)" />
                            
                            <Box>
                                <Flex justify="space-between" align="center" mb={2}>
                                    <Box>
                                        <Text color="gray.300" fontWeight="medium">Esperanza (Expectancy)</Text>
                                        <Text fontSize="xs" color="gray.500">
                                            ± {formatCurrency(portfolioStats.ci95)} (95% CI)
                                        </Text>
                                    </Box>
                                    <Text fontSize="xl" fontWeight="bold" color={portfolioStats.expectancy >= 0 ? '#4ade80' : '#f87171'}>
                                        {formatCurrency(portfolioStats.expectancy)}
                                    </Text>
                                </Flex>
                                <Flex justify="space-between">
                                    <Text color="gray.400">Net Profit</Text>
                                    <Text color={portfolioStats.totalNet >= 0 ? '#4ade80' : '#f87171'}>{formatCurrency(portfolioStats.totalNet)}</Text>
                                </Flex>
                            </Box>

                            <SimpleGrid columns={2} spacing={6} pt={2}>
                                <Box bg="var(--bg)" p={4} borderRadius="md" textAlign="center">
                                    <Text fontSize="xs" color="gray.500" mb={1}>Win Rate</Text>
                                    <Text fontWeight="bold" fontSize="lg">{(portfolioStats.winRate * 100).toFixed(1)}%</Text>
                                </Box>
                                <Box bg="var(--bg)" p={4} borderRadius="md" textAlign="center">
                                    <Text fontSize="xs" color="gray.500" mb={1}>Profit Factor</Text>
                                    <Text fontWeight="bold" fontSize="lg">{portfolioStats.profitFactor.toFixed(2)}</Text>
                                </Box>
                                <Box bg="var(--bg)" p={4} borderRadius="md" textAlign="center">
                                    <Text fontSize="xs" color="gray.500" mb={1}>Recovery Factor</Text>
                                    <Text fontWeight="bold" fontSize="lg" color={portfolioStats.recoveryFactor > 6 ? '#4ade80' : portfolioStats.recoveryFactor > 3 ? '#fbbf24' : '#f87171'}>
                                        {portfolioStats.recoveryFactor.toFixed(2)}
                                    </Text>
                                </Box>
                                <Box bg="var(--bg)" p={4} borderRadius="md" textAlign="center">
                                    <Text fontSize="xs" color="gray.500" mb={1}>SQN</Text>
                                    <Text fontWeight="bold" fontSize="lg" color={portfolioStats.sqn >= 3 ? '#4ade80' : portfolioStats.sqn >= 1.6 ? '#fbbf24' : '#f87171'}>
                                        {portfolioStats.sqn.toFixed(2)}
                                    </Text>
                                    <Badge size="sm" mt={1} colorScheme={portfolioStats.sqn >= 3 ? 'green' : portfolioStats.sqn >= 1.6 ? 'yellow' : 'red'}>
                                        {portfolioStats.sqn < 1.6 ? 'Pobre' : portfolioStats.sqn < 2 ? 'Promedio' : portfolioStats.sqn < 3 ? 'Bueno' : portfolioStats.sqn < 5 ? 'Excelente' : 'Holy Grail'}
                                    </Badge>
                                </Box>
                                <Box bg="var(--bg)" p={4} borderRadius="md" textAlign="center">
                                    <Text fontSize="xs" color="gray.500" mb={1}>Kelly %</Text>
                                    <Text fontWeight="bold" fontSize="lg" color={portfolioStats.kellyPct > 0 ? '#4ade80' : '#f87171'}>
                                        {(portfolioStats.kellyPct * 100).toFixed(1)}%
                                    </Text>
                                </Box>
                                <Box bg="var(--bg)" p={4} borderRadius="md" textAlign="center">
                                    <Text fontSize="xs" color="gray.500" mb={1}>Max DD</Text>
                                    <Text fontWeight="bold" fontSize="lg" color="#f87171">
                                        {formatCurrency(portfolioStats.maxDd)}
                                    </Text>
                                </Box>
                                <Box bg="var(--bg)" p={4} borderRadius="md" textAlign="center">
                                    <Text fontSize="xs" color="gray.500" mb={1}>Max Loss Streak</Text>
                                    <Text fontWeight="bold" fontSize="lg" color="#f87171">
                                        {portfolioStats.maxLossStreak}
                                    </Text>
                                </Box>
                            </SimpleGrid>

                            <Box mt={4} pt={6} borderTop="1px solid var(--border)">
                                <Text fontSize="sm" color="gray.400" mb={4} fontWeight="medium">Análisis de Rachas (Streaks)</Text>
                                <SimpleGrid columns={2} spacing={6}>
                                    <Box bg="rgba(16, 185, 129, 0.1)" p={4} borderRadius="md" textAlign="center">
                                        <Text fontSize="xs" color="green.400" mb={1}>Racha Ganadora Max</Text>
                                        <Text fontWeight="bold" fontSize="xl" color="green.400">{portfolioStats.maxWinStreak} trades</Text>
                                    </Box>
                                    <Box bg="rgba(239, 68, 68, 0.1)" p={4} borderRadius="md" textAlign="center">
                                        <Text fontSize="xs" color="red.400" mb={1}>Racha Perdedora Max</Text>
                                        <Text fontWeight="bold" fontSize="xl" color="red.400">{portfolioStats.maxLossStreak} trades</Text>
                                        <Text fontSize="xx-small" color="gray.500" mt={1}>
                                            Prob. Teórica: {(Math.pow(1 - portfolioStats.winRate, portfolioStats.maxLossStreak) * 100).toPrecision(2)}%
                                        </Text>
                                    </Box>
                                </SimpleGrid>
                            </Box>
                        </VStack>
                    ) : (
                        <Text color="gray.500" textAlign="center" py={10}>Selecciona estrategias para ver el análisis</Text>
                    )}
                </Box>
            </SimpleGrid>
          </Card>

          {/* --- What-If Analysis Section --- */}
          <Card title="Análisis de Sensibilidad (What-If)">
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={8}>
                <VStack align="stretch" spacing={6}>
                    <Text fontSize="sm" color="gray.400">
                        Simula cómo afectarían costos adicionales (Slippage o Comisiones) a la esperanza matemática de tu portafolio actual.
                    </Text>
                    
                    <Box>
                        <Text mb={2} fontSize="sm">Slippage Adicional por Trade ($)</Text>
                        <HStack>
                            <Slider.Root 
                                flex="1" 
                                min={0} 
                                max={50} 
                                step={0.5} 
                                value={[extraSlippage]} 
                                onValueChange={(e) => setExtraSlippage(e.value[0])}
                            >
                                <Slider.Track bg="var(--border)">
                                    <Slider.Range bg="var(--accent)" />
                                </Slider.Track>
                                <Slider.Thumb index={0} boxSize={4} />
                            </Slider.Root>
                            <Input 
                                type="number"
                                maxW="80px" 
                                mr="2rem" 
                                value={extraSlippage} 
                                onChange={(e) => setExtraSlippage(parseFloat(e.target.value) || 0)}
                                min={0}
                                max={100}
                                size="sm"
                            />
                        </HStack>
                    </Box>

                    <Box>
                        <Text mb={2} fontSize="sm">Comisión Adicional por Trade ($)</Text>
                        <HStack>
                            <Slider.Root 
                                flex="1" 
                                min={0} 
                                max={20} 
                                step={0.1} 
                                value={[extraCommission]} 
                                onValueChange={(e) => setExtraCommission(e.value[0])}
                            >
                                <Slider.Track bg="var(--border)">
                                    <Slider.Range bg="var(--accent)" />
                                </Slider.Track>
                                <Slider.Thumb index={0} boxSize={4} />
                            </Slider.Root>
                            <Input 
                                type="number"
                                maxW="80px" 
                                mr="2rem" 
                                value={extraCommission} 
                                onChange={(e) => setExtraCommission(parseFloat(e.target.value) || 0)}
                                min={0}
                                max={50}
                                size="sm"
                            />
                        </HStack>
                    </Box>
                </VStack>

                <Box overflowX="auto">
                    <Table.Root variant="simple" size="sm">
                        <Table.Header>
                            <Table.Row>
                                <Table.ColumnHeader>Métrica</Table.ColumnHeader>
                                <Table.ColumnHeader numeric>Actual</Table.ColumnHeader>
                                <Table.ColumnHeader numeric>Simulado</Table.ColumnHeader>
                                <Table.ColumnHeader numeric>Diferencia</Table.ColumnHeader>
                            </Table.Row>
                        </Table.Header>
                        <Table.Body>
                            <Table.Row>
                                <Table.Cell>Esperanza</Table.Cell>
                                <Table.Cell numeric color={portfolioStats?.expectancy >= 0 ? 'green.400' : 'red.400'}>
                                    {portfolioStats ? formatCurrency(portfolioStats.expectancy) : '-'}
                                </Table.Cell>
                                <Table.Cell numeric fontWeight="bold" color={whatIfStats?.expectancy >= 0 ? 'green.400' : 'red.400'}>
                                    {whatIfStats ? formatCurrency(whatIfStats.expectancy) : '-'}
                                </Table.Cell>
                                <Table.Cell numeric color="red.300">
                                    {whatIfStats && portfolioStats ? formatCurrency(whatIfStats.expectancy - portfolioStats.expectancy) : '-'}
                                </Table.Cell>
                            </Table.Row>
                            <Table.Row>
                                <Table.Cell>Net Profit</Table.Cell>
                                <Table.Cell numeric color={portfolioStats?.totalNet >= 0 ? 'green.400' : 'red.400'}>
                                    {portfolioStats ? formatCurrency(portfolioStats.totalNet) : '-'}
                                </Table.Cell>
                                <Table.Cell numeric fontWeight="bold" color={whatIfStats?.totalNet >= 0 ? 'green.400' : 'red.400'}>
                                    {whatIfStats ? formatCurrency(whatIfStats.totalNet) : '-'}
                                </Table.Cell>
                                <Table.Cell numeric color="red.300">
                                    {whatIfStats && portfolioStats ? formatCurrency(whatIfStats.totalNet - portfolioStats.totalNet) : '-'}
                                </Table.Cell>
                            </Table.Row>
                            <Table.Row>
                                <Table.Cell>SQN</Table.Cell>
                                <Table.Cell numeric>
                                    {portfolioStats ? portfolioStats.sqn.toFixed(2) : '-'}
                                </Table.Cell>
                                <Table.Cell numeric fontWeight="bold" color={whatIfStats?.sqn >= 2 ? (whatIfStats.sqn >= 3 ? 'green.400' : 'yellow.400') : 'red.400'}>
                                    {whatIfStats ? whatIfStats.sqn.toFixed(2) : '-'}
                                </Table.Cell>
                                <Table.Cell numeric color="red.300">
                                    {whatIfStats && portfolioStats ? (whatIfStats.sqn - portfolioStats.sqn).toFixed(2) : '-'}
                                </Table.Cell>
                            </Table.Row>
                            <Table.Row>
                                <Table.Cell>Profit Factor</Table.Cell>
                                <Table.Cell numeric>
                                    {portfolioStats ? portfolioStats.profitFactor.toFixed(2) : '-'}
                                </Table.Cell>
                                <Table.Cell numeric fontWeight="bold">
                                    {whatIfStats ? whatIfStats.profitFactor.toFixed(2) : '-'}
                                </Table.Cell>
                                <Table.Cell numeric color="red.300">
                                    {whatIfStats && portfolioStats ? (whatIfStats.profitFactor - portfolioStats.profitFactor).toFixed(2) : '-'}
                                </Table.Cell>
                            </Table.Row>
                        </Table.Body>
                    </Table.Root>
                </Box>
            </SimpleGrid>
          </Card>

      </VStack>
    </Box>
  )
}
