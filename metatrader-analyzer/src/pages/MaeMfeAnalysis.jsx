import React, { useState, useMemo, useRef } from 'react'
import Papa from 'papaparse'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell, BarChart, Bar } from 'recharts'
import Card from '../components/ui/Card'
import TooltipIcon from '../components/ui/TooltipIcon'
import { Box, Button, Flex, Heading, Icon, NativeSelect, SimpleGrid, Text } from '@chakra-ui/react'
import { FaUpload, FaFlask } from 'react-icons/fa'
import { formatCurrency } from '../shared/config/format'

export default function MaeMfeAnalysis() {
  const [data, setData] = useState([])
  const [fileName, setFileName] = useState('')
  const [filterSymbol, setFilterSymbol] = useState('All')
  const [filterType, setFilterType] = useState('All')
  
  // Simulation State
  const [simulatedSL, setSimulatedSL] = useState(0)
  const [simulatedTP, setSimulatedTP] = useState(0)
  const [isSimulating, setIsSimulating] = useState(false)

  const fileInputRef = useRef(null)

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    setFileName(file.name)

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: ';', // Important for the format provided
      complete: (results) => {
        const processed = results.data
          .map((row) => {
            const mae = parseFloat(row['MAE ($)'])
            const mfe = parseFloat(row['MFE ($)'])
            const profit = parseFloat(row['Profit/Loss'])

            if (isNaN(mae) || isNaN(mfe)) return null

            return {
              ticket: row['Ticket'],
              mae: Math.abs(mae), // Ensure positive values for analysis
              mfe: Math.abs(mfe),
              profit: profit,
              type: row['Type'],
              symbol: row['Symbol']
            }
          })
          .filter(Boolean)

        setData(processed)
      }
    })
  }

  // Extract unique symbols for filter
  const symbols = useMemo(() => {
    return ['All', ...new Set(data.map(d => d.symbol))]
  }, [data])

  // Filter data
  const filteredData = useMemo(() => {
    return data.filter(d => {
      const symbolMatch = filterSymbol === 'All' || d.symbol === filterSymbol
      const typeMatch = filterType === 'All' || d.type === filterType
      return symbolMatch && typeMatch
    })
  }, [data, filterSymbol, filterType])

  // Calculate all analysis data in a single pass
  const analysisData = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        stats: null,
        histograms: { mae: [], mfe: [] },
        scatterData: { winners: [], losers: [], profitable: [] },
        simulation: null
      }
    }

    let sumMae = 0
    let sumMfe = 0
    let sumMaeWinners = 0
    let sumMaeLosers = 0
    let sumMfeWinners = 0
    let maxMfe = 0
    let maxMae = 0
    let totalProfit = 0
    
    const winners = []
    const losers = []
    
    // Arrays for histogram calculation
    const maeValues = []
    const mfeValues = []

    // Simulation accumulators
    let simTotalProfit = 0
    let simWins = 0
    let simLosses = 0

    // Single pass for basic stats and data separation
    filteredData.forEach(d => {
      // Accumulate totals
      sumMae += d.mae
      sumMfe += d.mfe
      maxMfe = Math.max(maxMfe, d.mfe)
      maxMae = Math.max(maxMae, d.mae)
      totalProfit += d.profit
      
      maeValues.push(d.mae)
      mfeValues.push(d.mfe)

      if (d.profit > 0) {
        winners.push(d)
        sumMaeWinners += d.mae
        sumMfeWinners += d.mfe
      } else {
        losers.push(d)
        sumMaeLosers += d.mae
      }

      // Simulation Logic
      if (isSimulating) {
        let simProfit = d.profit
        
        // Check SL first (Conservative assumption: Hit SL before TP if both in range, unless we have timestamps)
        // Note: For winning trades, usually MFE happens before exit. For losing trades, MAE happens before exit.
        // A robust simulator needs tick data, but we can approximate:
        // 1. If MAE >= SL Limit -> Stopped Out
        // 2. Else If MFE >= TP Limit -> Take Profit
        // 3. Else -> Original Result (or capped if necessary)

        const slLimit = simulatedSL > 0 ? simulatedSL : Infinity
        const tpLimit = simulatedTP > 0 ? simulatedTP : Infinity

        if (d.mae >= slLimit) {
          simProfit = -slLimit
        } else if (d.mfe >= tpLimit) {
          simProfit = tpLimit
        }
        
        simTotalProfit += simProfit
        if (simProfit > 0) simWins++
        else simLosses++
      }
    })

    const count = filteredData.length
    const winnersCount = winners.length
    const losersCount = losers.length

    // Helper for histogram creation
    const createHistogram = (values, binCount = 10) => {
      if (values.length === 0) return []
      const min = Math.min(...values)
      const max = Math.max(...values)
      const range = max - min
      const binSize = range / binCount || 1

      const bins = Array.from({ length: binCount }, (_, i) => ({
        range: `${(min + i * binSize).toFixed(1)} - ${(min + (i + 1) * binSize).toFixed(1)}`,
        count: 0,
        min: min + i * binSize,
        max: min + (i + 1) * binSize
      }))

      values.forEach(v => {
        const binIndex = Math.min(
          Math.floor((v - min) / binSize),
          binCount - 1
        )
        if (binIndex >= 0) bins[binIndex].count++
      })

      return bins
    }

    const stats = {
      count,
      totalProfit,
      avgMae: sumMae / count,
      avgMfe: sumMfe / count,
      avgMaeWinners: winnersCount ? sumMaeWinners / winnersCount : 0,
      avgMaeLosers: losersCount ? sumMaeLosers / losersCount : 0,
      avgMfeWinners: winnersCount ? sumMfeWinners / winnersCount : 0,
      maxMfe,
      maxMae,
      winRate: (winnersCount / count) * 100
    }

    return {
      stats,
      histograms: {
        mae: createHistogram(maeValues),
        mfe: createHistogram(mfeValues)
      },
      scatterData: {
        winners,
        losers,
        profitable: winners // Alias for the second chart
      },
      simulation: isSimulating ? {
        totalProfit: simTotalProfit,
        winRate: (simWins / count) * 100,
        count,
        wins: simWins,
        losses: simLosses,
        improvement: simTotalProfit - totalProfit
      } : null
    }
  }, [filteredData, isSimulating, simulatedSL, simulatedTP])

  const { stats, histograms, scatterData, simulation } = analysisData

  return (
    <Box p={6}>
      <Flex direction="column" gap={6} mb={10}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
          <Heading size="lg" color="white">MAE vs MFE Analysis</Heading>
          
          <Flex align="center" gap={3}>
            <input 
              type="file" 
              accept=".csv"
              ref={fileInputRef}
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            <Button 
              leftIcon={<Icon as={FaUpload} />} 
              colorScheme="blue" 
              onClick={() => fileInputRef.current?.click()}
              size="sm"
            >
              Upload CSV
            </Button>
            {fileName && <Text fontSize="sm" color="gray.400">{fileName}</Text>}
          </Flex>
        </Flex>

        {/* Filters */}
        {data.length > 0 && (
          <Flex gap={4} wrap="wrap">
            <NativeSelect.Root w="200px">
              <NativeSelect.Field 
                value={filterSymbol} 
                onChange={(e) => setFilterSymbol(e.target.value)}
                bg="gray.800" 
                borderColor="gray.600"
                color="white"
              >
                {symbols.map(s => <option key={s} value={s} style={{background: '#1f2937'}}>{s}</option>)}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
            <NativeSelect.Root w="200px">
              <NativeSelect.Field 
                value={filterType} 
                onChange={(e) => setFilterType(e.target.value)}
                bg="gray.800" 
                borderColor="gray.600"
                color="white"
              >
                <option value="All" style={{background: '#1f2937'}}>Todos los Tipos</option>
                <option value="buy" style={{background: '#1f2937'}}>Buy</option>
                <option value="sell" style={{background: '#1f2937'}}>Sell</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Flex>
        )}

        {data.length === 0 && (
          <Card p={6}>
             <Text color="gray.400">Sube un archivo CSV con columnas "MAE ($)" y "MFE ($)" para visualizar el análisis.</Text>
          </Card>
        )}
      </Flex>

      {filteredData.length > 0 && (
        <Flex direction="column" gap={6}>
          
          {/* Optimization Lab */}
          <Card 
            title="Laboratorio de Optimización (Simulador)" 
            right={<TooltipIcon text="Simula cómo cambiaría tu rentabilidad si hubieras aplicado límites estrictos de Stop Loss (basado en MAE) y Take Profit (basado en MFE)." />}
          >
            <Flex direction="column" gap={6} mt={4}>
              <Flex gap={8} wrap="wrap">
                <Box flex={1} minW="200px">
                  <Text mb={2} fontSize="sm" color="gray.400">Límite MAE (Stop Loss Teórico)</Text>
                  <Flex align="center" gap={4}>
                    <input 
                      type="range"
                      min="0"
                      max={Math.ceil(stats?.maxMae || 100)}
                      step="0.1"
                      value={simulatedSL}
                      onChange={(e) => {
                        setSimulatedSL(parseFloat(e.target.value))
                        setIsSimulating(true)
                      }}
                      style={{
                        width: '100%',
                        cursor: 'pointer',
                        accentColor: '#ef4444'
                      }}
                    />
                    <Text w="60px" textAlign="right" fontWeight="bold">{simulatedSL.toFixed(1)}</Text>
                  </Flex>
                </Box>
                
                <Box flex={1} minW="200px">
                  <Text mb={2} fontSize="sm" color="gray.400">Objetivo MFE (Take Profit Teórico)</Text>
                  <Flex align="center" gap={4}>
                    <input 
                      type="range"
                      min="0"
                      max={Math.ceil(stats?.maxMfe || 100)}
                      step="0.1"
                      value={simulatedTP}
                      onChange={(e) => {
                        setSimulatedTP(parseFloat(e.target.value))
                        setIsSimulating(true)
                      }}
                      style={{
                        width: '100%',
                        cursor: 'pointer',
                        accentColor: '#22c55e'
                      }}
                    />
                    <Text w="60px" textAlign="right" fontWeight="bold">{simulatedTP.toFixed(1)}</Text>
                  </Flex>
                </Box>

                <Flex align="end">
                  <Button 
                    size="sm" 
                    colorScheme="gray" 
                    onClick={() => {
                      setSimulatedSL(0)
                      setSimulatedTP(0)
                      setIsSimulating(false)
                    }}
                    leftIcon={<Icon as={FaFlask} />}
                  >
                    Reset
                  </Button>
                </Flex>
              </Flex>

              {simulation && (
                <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} bg="gray.800" p={4} borderRadius="md" border="1px dashed" borderColor="gray.600">
                  <Box>
                    <Text fontSize="xs" color="gray.400">Profit Original vs Simulado</Text>
                    <Flex align="baseline" gap={2}>
                      <Text fontSize="xl" fontWeight="bold" color={simulation.totalProfit >= stats.totalProfit ? "green.400" : "red.400"}>
                        {formatCurrency(simulation.totalProfit)}
                      </Text>
                      <Text fontSize="xs" color="gray.500" as="s">
                        {formatCurrency(stats.totalProfit)}
                      </Text>
                    </Flex>
                    <Text fontSize="xs" color={simulation.improvement > 0 ? "green.300" : "red.300"}>
                      {simulation.improvement > 0 ? "+" : ""}{formatCurrency(simulation.improvement)}
                    </Text>
                  </Box>
                  
                  <Box>
                    <Text fontSize="xs" color="gray.400">Win Rate Simulado</Text>
                    <Flex align="baseline" gap={2}>
                      <Text fontSize="xl" fontWeight="bold" color="white">
                        {simulation.winRate.toFixed(1)}%
                      </Text>
                      <Text fontSize="xs" color="gray.500">
                        (Prev: {stats.winRate.toFixed(1)}%)
                      </Text>
                    </Flex>
                  </Box>

                  <Box>
                    <Text fontSize="xs" color="gray.400">Trades Afectados</Text>
                    <Text fontSize="xl" fontWeight="bold" color="white">
                      {simulation.count}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      (W: {simulation.wins} / L: {simulation.losses})
                    </Text>
                  </Box>
                </SimpleGrid>
              )}
            </Flex>
          </Card>

          {/* Stats Cards */}
          <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap={4}>
            <Card>
              <Box>
                <Text color="gray.400" fontSize="sm">Total Trades</Text>
                <Text color="white" fontSize="2xl" fontWeight="bold">{stats?.count}</Text>
                <Text color="gray.500" fontSize="xs">Win Rate: {stats?.winRate.toFixed(1)}%</Text>
              </Box>
            </Card>
            <Card>
              <Box>
                <Text color="gray.400" fontSize="sm">Promedio MAE (Winners)</Text>
                <Text color="red.300" fontSize="2xl" fontWeight="bold">{formatCurrency(stats?.avgMaeWinners)}</Text>
                <Text color="gray.500" fontSize="xs">vs Losers: {formatCurrency(stats?.avgMaeLosers)}</Text>
              </Box>
            </Card>
            <Card>
              <Box>
                <Text color="gray.400" fontSize="sm">Promedio MFE (Winners)</Text>
                <Text color="green.300" fontSize="2xl" fontWeight="bold">{formatCurrency(stats?.avgMfeWinners)}</Text>
                <Text color="gray.500" fontSize="xs">Avg General: {formatCurrency(stats?.avgMfe)}</Text>
              </Box>
            </Card>
            <Card>
              <Box>
                <Text color="gray.400" fontSize="sm">Eficiencia Salida (Est.)</Text>
                <Text color="blue.300" fontSize="2xl" fontWeight="bold">
                  {stats?.avgMfeWinners ? ((stats.avgMfeWinners / (stats.avgMfeWinners + stats.avgMaeWinners)) * 100).toFixed(1) : 0}%
                </Text>
                <Text color="gray.500" fontSize="xs">MFE / (MFE + MAE)</Text>
              </Box>
            </Card>
          </SimpleGrid>

          {/* Histograms */}
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
            <Card 
              title="Distribución de MAE" 
              right={<TooltipIcon text="Muestra la frecuencia de las Excursiones Adversas Máximas (MAE). Ayuda a identificar cuánto suele ir el precio en contra antes de cerrarse o recuperarse. Útil para optimizar Stop Loss." />}
            >
              <Box h="300px" mt={4}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={histograms.mae}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2b2f3f" />
                    <XAxis dataKey="range" tick={{ fontSize: 10, fill: '#9ca3af' }} stroke="#2b2f3f" />
                    <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} stroke="#2b2f3f" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                    />
                    <Bar dataKey="count" fill="#ef4444" name="Frecuencia" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Card>

            <Card 
              title="Distribución de MFE" 
              right={<TooltipIcon text="Muestra la frecuencia de las Excursiones Favorables Máximas (MFE). Indica el potencial máximo de ganancia alcanzado durante las operaciones. Útil para optimizar Take Profit." />}
            >
              <Box h="300px" mt={4}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={histograms.mfe}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2b2f3f" />
                    <XAxis dataKey="range" tick={{ fontSize: 10, fill: '#9ca3af' }} stroke="#2b2f3f" />
                    <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} stroke="#2b2f3f" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                    />
                    <Bar dataKey="count" fill="#22c55e" name="Frecuencia" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Card>
          </SimpleGrid>

          {/* Scatter Plots */}
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
            <Card 
              title="MAE vs MFE (Riesgo vs Recompensa)" 
              right={<TooltipIcon text="Relaciona el riesgo asumido (MAE) con el beneficio potencial (MFE) de cada operación. Los puntos verdes son ganadores, los rojos perdedores. Busca asimetría favorable (poco MAE, mucho MFE)." />}
            >
                <Box h="400px" mt={4}>
                <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2b2f3f" />
                    <XAxis 
                        type="number" 
                        dataKey="mae" 
                        name="MAE" 
                        label={{ value: 'MAE (Adverse)', position: 'bottom', offset: 0, fill: '#9ca3af' }} 
                        tick={{ fill: '#9ca3af' }}
                        stroke="#2b2f3f"
                    />
                    <YAxis 
                        type="number" 
                        dataKey="mfe" 
                        name="MFE" 
                        label={{ value: 'MFE (Favorable)', angle: -90, position: 'insideLeft', fill: '#9ca3af' }} 
                        tick={{ fill: '#9ca3af' }}
                        stroke="#2b2f3f"
                    />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
                    <ReferenceLine y={0} stroke="#6b7280" />
                    <ReferenceLine x={0} stroke="#6b7280" />
                    <Scatter name="Winners" data={scatterData.winners} fill="#4ade80" />
                    <Scatter name="Losers" data={scatterData.losers} fill="#f87171" />
                    </ScatterChart>
                </ResponsiveContainer>
                </Box>
            </Card>

            <Card 
              title="Eficiencia de Salida (Profit vs MFE)" 
              right={<TooltipIcon text="Compara el beneficio realmente capturado (Profit) vs el máximo que estuvo disponible (MFE). Puntos cercanos a la línea diagonal indican alta eficiencia de salida (se capturó casi todo el movimiento)." />}
            >
                <Box h="400px" mt={4}>
                <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2b2f3f" />
                    <XAxis 
                        type="number" 
                        dataKey="mfe" 
                        name="MFE" 
                        label={{ value: 'MFE (Potencial Máximo)', position: 'bottom', offset: 0, fill: '#9ca3af' }} 
                        tick={{ fill: '#9ca3af' }}
                        stroke="#2b2f3f"
                    />
                    <YAxis 
                        type="number" 
                        dataKey="profit" 
                        name="Profit" 
                        label={{ value: 'Profit Realizado', angle: -90, position: 'insideLeft', fill: '#9ca3af' }} 
                        tick={{ fill: '#9ca3af' }}
                        stroke="#2b2f3f"
                    />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
                    <ReferenceLine segment={[{x: 0, y: 0}, {x: stats?.maxMfe || 100, y: stats?.maxMfe || 100}]} stroke="#6b7280" strokeDasharray="3 3" label={{ position: 'top', value: 'Eficiencia 100%', fill: '#6b7280', fontSize: 12 }} />
                    <Scatter name="Profitable Trades" data={scatterData.profitable} fill="#3b82f6" />
                    </ScatterChart>
                </ResponsiveContainer>
                </Box>
            </Card>
          </SimpleGrid>
        </Flex>
      )}
    </Box>
  )
}

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload
    return (
      <Box bg="gray.800" p={3} border="1px solid" borderColor="gray.700" borderRadius="md" shadow="lg">
        <Text fontWeight="bold" color="white">Ticket: {data.ticket}</Text>
        <Text fontSize="sm" color={data.profit >= 0 ? 'green.400' : 'red.400'}>
          Profit: {formatCurrency(data.profit)}
        </Text>
        <Text fontSize="sm" color="gray.300">MAE: {formatCurrency(data.mae)}</Text>
        <Text fontSize="sm" color="gray.300">MFE: {formatCurrency(data.mfe)}</Text>
        <Text fontSize="xs" color="gray.500">{data.symbol} ({data.type})</Text>
      </Box>
    )
  }
  return null
}
