import React, { useMemo, useState } from 'react'
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, Legend, CartesianGrid, ReferenceLine, BarChart, Bar, Cell, LineChart, Line } from 'recharts'
import { Box, Flex, Text, SimpleGrid, VStack, HStack, Checkbox, Stack, Badge, Slider, Input, Table } from '@chakra-ui/react'
import Card from '../components/ui/Card'
import { useStore } from '../store/useStore'
import { selectFilteredTrades } from '../features/trades/selectors'
import { computeStats } from '../features/strategy/selectors'
import { formatCurrency } from '../shared/config/format'
import { COLORS } from '../shared/constants/colors'
import FilterBar from '../components/FilterBar'
import ProbabilityConeChart from '../components/charts/ProbabilityConeChart'
import StreakDistributionChart from '../components/charts/StreakDistributionChart'
import RMultipleChart from '../components/charts/RMultipleChart'
import MonteCarloAnalysis from '../components/MonteCarloAnalysis'
import ExpectancyBreakdown from '../components/charts/ExpectancyBreakdown'
import ExpectancyMatrix from '../components/charts/ExpectancyMatrix'
import KellyCriterion from '../components/charts/KellyCriterion'
import CorrelationMatrix from '../components/charts/CorrelationMatrix'
import CalendarHeatmap from '../components/charts/CalendarHeatmap'
import RiskOfRuinSimulator from '../components/charts/RiskOfRuinSimulator'
import OutlierAnalysis from '../components/charts/OutlierAnalysis'
import StabilityAnalysis from '../components/charts/StabilityAnalysis'
import StagnationAnalysis from '../components/charts/StagnationAnalysis'
import RobustnessMetrics from '../components/charts/RobustnessMetrics'
import ScenarioSimulator from '../components/charts/ScenarioSimulator'

export default function ExpectancyAnalysis() {
  const { trades, filters, selectedStrategies, setSelectedStrategies } = useStore()
  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])
  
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
    const timeSortedTrades = [...portfolioTrades].sort((a, b) => (a.closeTime?.getTime() || 0) - (b.closeTime?.getTime() || 0))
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
      x: s.total, // Frequency
      y: s.expectancy, // Expectancy
      z: s.profitFactor, // Bubble size context (or could be Total Net)
      net: s.totalNet,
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
    <div className="page-container">
      <div className="header-actions">
        <h1 className="page-title">Análisis de Esperanza Matemática</h1>
        <FilterBar />
      </div>

      <VStack spacing={12} align="stretch" pb={16}>
        
        {/* --- Top Section: Scatter & Explanation --- */}
        <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={12}>
          <Card title="Esperanza vs Frecuencia" minH="450px">
            <Box height="400px" width="100%">
              <ResponsiveContainer>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis type="number" dataKey="x" name="Trades" unit="" label={{ value: 'Cantidad de Trades', position: 'bottom', offset: 0, fill: '#718096', fontSize: 12 }} stroke="#718096" fontSize={12} />
                  <YAxis type="number" dataKey="y" name="Expectancy" unit="$" label={{ value: 'Esperanza ($)', angle: -90, position: 'insideLeft', fill: '#718096', fontSize: 12 }} stroke="#718096" fontSize={12} />
                  <ZAxis type="number" dataKey="z" range={[50, 400]} name="Profit Factor" />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                                <div className="custom-tooltip" style={{ backgroundColor: 'var(--panel)', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.3)' }}>
                                    <p className="label" style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '4px'}}>{data.name}</p>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'auto auto', gap: '4px 12px', fontSize: '0.85rem' }}>
                                      <span style={{ color: 'gray' }}>Esperanza:</span> <span style={{ color: data.y >= 0 ? '#4ade80' : '#f87171', fontWeight: 'bold'}}>{formatCurrency(data.y)}</span>
                                      <span style={{ color: 'gray' }}>Trades:</span> <span>{data.x}</span>
                                      <span style={{ color: 'gray' }}>Profit Factor:</span> <span>{data.z.toFixed(2)}</span>
                                      <span style={{ color: 'gray' }}>Neto:</span> <span>{formatCurrency(data.net)}</span>
                                    </div>
                                </div>
                            );
                        }
                        return null;
                    }}
                  />
                  <Legend wrapperStyle={{ paddingTop: '10px' }} />
                  <ReferenceLine y={0} stroke="#666" strokeDasharray="3 3" />
                  <Scatter name="Estrategias" data={scatterData} fill="#8884d8">
                    {scatterData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.selected ? '#818cf8' : '#4b5563'} fillOpacity={entry.selected ? 1 : 0.4} stroke={entry.selected ? '#fff' : 'none'} strokeWidth={1} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </Box>
            <Text fontSize="xs" color="gray.500" mt={4} textAlign="center">
              * Eje Y: Esperanza ($/trade) | Eje X: Cantidad de Trades | Burbuja: Profit Factor.
              <br />
              Las estrategias en la zona superior derecha son las ideales (Alta esperanza, alta frecuencia). Representa cuánto ganas en promedio por cada operación.
            </Text>
          </Card>

          <Card title="Ranking de Esperanza por Estrategia" minH="450px">
            <Box height="400px" width="100%">
                <ResponsiveContainer>
                    <BarChart
                        layout="vertical"
                        data={distributionData.slice(0, 15)} // Top 15 to fit
                        margin={{ top: 10, right: 30, left: 40, bottom: 5 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2}/>
                        <XAxis type="number" stroke="#718096" fontSize={12} tickFormatter={(val) => `$${val}`} />
                        <YAxis dataKey="strategy" type="category" width={100} tick={{fontSize: 11, fill: '#A0AEC0'}} stroke="#718096" />
                        <Tooltip 
                             cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                             contentStyle={{ backgroundColor: 'var(--panel)', borderColor: 'var(--border)', color: 'var(--text)', borderRadius: '8px' }}
                             formatter={(value) => [formatCurrency(value), 'Esperanza']}
                             labelStyle={{ color: 'var(--accent)', fontWeight: 'bold', marginBottom: '4px' }}
                        />
                        <ReferenceLine x={0} stroke="#666" />
                        <Bar dataKey="expectancy" name="Esperanza ($)" radius={[0, 4, 4, 0]} barSize={20}>
                            {distributionData.slice(0, 15).map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.expectancy >= 0 ? (entry.selected ? '#4ade80' : '#22c55e') : '#f87171'} opacity={entry.selected ? 1 : 0.5} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </Box>
            <Text fontSize="xs" color="gray.500" mt={4} textAlign="center">
                Clasificación de estrategias por su Esperanza Matemática (Beneficio promedio neto por trade). 
                Prioriza las estrategias superiores (barras verdes) para maximizar el retorno por esfuerzo operativo.
            </Text>
          </Card>
        </SimpleGrid>

        {portfolioStats && (
            <Box mb={12}>
                <RobustnessMetrics trades={portfolioStats.sortedTrades} />
            </Box>
        )}

        {portfolioStats && (
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={12}>
              <Card title="Posición en Matriz de Esperanza">
                <ExpectancyMatrix 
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
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={12}>
                <Card title="Proyección de Cono de Probabilidad (Próximos 100 Trades)">
                    <ProbabilityConeChart 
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
        {rollingData.length > 0 && (
            <Card title="Evolución de la Esperanza (Rolling 50 trades)">
                <Box height="300px" width="100%">
                    <ResponsiveContainer>
                        <LineChart data={rollingData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                            <XAxis dataKey="index" tick={false} label={{ value: 'Trades (Secuencia Temporal)', position: 'bottom', offset: 0 }} />
                            <YAxis domain={['auto', 'auto']} />
                            <Tooltip 
                                contentStyle={{ backgroundColor: 'var(--panel)', borderColor: 'var(--border)', color: 'var(--text)' }}
                                formatter={(value) => formatCurrency(value)}
                                labelFormatter={(label) => `Trade #${label}`}
                            />
                            <ReferenceLine y={0} stroke="#666" strokeDasharray="3 3" />
                            <Line type="monotone" dataKey="expectancy" stroke="var(--accent)" dot={false} strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                </Box>
                <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
                    Muestra cómo cambia la esperanza matemática del portafolio seleccionado en una ventana móvil de 50 operaciones. Una tendencia bajista indica degradación del sistema.
                </Text>
            </Card>
        )}

        {/* --- Advanced Distribution Analysis --- */}
        {portfolioStats && portfolioStats.totalTrades > 0 && (
            <>
                <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={12}>
                    <StreakDistributionChart trades={portfolioStats.sortedTrades} />
                    <RMultipleChart trades={portfolioStats.sortedTrades} />
                </SimpleGrid>
                
                <Card title="Mapa de Calor de Rendimiento (Pérdidas/Ganancias)">
                    <CalendarHeatmap trades={portfolioStats.sortedTrades} />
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
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={12}>
                <MonteCarloAnalysis trades={portfolioStats.sortedTrades} />
                <OutlierAnalysis trades={portfolioStats.sortedTrades} />
            </SimpleGrid>
        )}

        {/* --- Stability & Stagnation (Expert Tools) --- */}
        {portfolioStats && portfolioStats.totalTrades > 50 && (
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={12}>
                <StabilityAnalysis trades={portfolioStats.sortedTrades} />
                <StagnationAnalysis trades={portfolioStats.sortedTrades} />
            </SimpleGrid>
        )}

        {/* --- Expectancy Breakdown --- */}
        {portfolioStats && portfolioStats.totalTrades > 0 && (
            <ExpectancyBreakdown trades={portfolioStats.sortedTrades} />
        )}

        {/* --- Portfolio Builder Section --- */}
        <Card title="Simulador de Portafolio: Selección y Resultado Combinado">
            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={8}>
                {/* Selection List */}
                <Box gridColumn={{ base: "span 1", md: "span 2" }}>
                    <Text mb={4} fontSize="sm" color="gray.400">Selecciona las estrategias para ver su Esperanza combinada:</Text>
                    <SimpleGrid columns={{ base: 2, sm: 3, md: 4 }} spacing={2} maxHeight="300px" overflowY="auto" css={{ '&::-webkit-scrollbar': { width: '4px' }, '&::-webkit-scrollbar-thumb': { background: '#333' } }}>
                        {stats.map(s => (
                            <HStack 
                                key={s.strategy} 
                                as="button" 
                                onClick={() => toggleStrategy(s.strategy)}
                                p={2} 
                                borderRadius="md" 
                                bg={portfolioSelection.has(s.strategy) ? 'rgba(99,102,241,0.2)' : 'transparent'} 
                                border="1px solid"
                                borderColor={portfolioSelection.has(s.strategy) ? 'var(--accent)' : 'var(--border)'}
                                _hover={{ borderColor: 'var(--accent)' }}
                                justifyContent="space-between"
                            >
                                <Text fontSize="xs" isTruncated title={s.strategy} fontWeight={portfolioSelection.has(s.strategy) ? "bold" : "normal"}>
                                    {s.strategy}
                                </Text>
                                <Badge colorScheme={s.expectancy > 0 ? 'green' : 'red'} fontSize="xx-small">
                                    {formatCurrency(s.expectancy)}
                                </Badge>
                            </HStack>
                        ))}
                    </SimpleGrid>

                    {portfolioSelection.size > 1 && portfolioStats && (
                        <Box mt={8} p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
                            <Text fontSize="md" fontWeight="bold" mb={4}>Correlación entre Estrategias Seleccionadas</Text>
                            <CorrelationMatrix 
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
    </div>
  )
}
