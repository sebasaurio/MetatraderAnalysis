import React, { useState, useMemo, useRef, useEffect } from 'react'
import Papa from 'papaparse'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell, BarChart, Bar, AreaChart, Area } from 'recharts'
import Card from '../components/ui/Card'
import TooltipIcon from '../components/ui/TooltipIcon'
import { Box, Button, Flex, Heading, Icon, NativeSelect, SimpleGrid, Text, Table, Tabs } from '@chakra-ui/react'
import { FaUpload, FaFlask, FaStethoscope, FaBalanceScale, FaChartLine } from 'react-icons/fa'
import { formatCurrency } from '../shared/config/format'

const formatDuration = (ms) => {
    if (!ms) return 'N/A'
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)
    
    if (days > 0) return `${days}d ${hours % 24}h`
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    if (minutes > 0) return `${minutes}m`
    return `${seconds}s`
}

export default function MaeMfeAnalysis() {
  const [data, setData] = useState([])
  const [fileName, setFileName] = useState('')
  const [filterSymbol, setFilterSymbol] = useState('All')
  const [filterType, setFilterType] = useState('All')
  
  // Simulation State
  const [simulatedSL, setSimulatedSL] = useState(0)
  const [simulatedTP, setSimulatedTP] = useState(0)
  const [simulatedBE, setSimulatedBE] = useState(0) // Break Even Trigger
  const [isSimulating, setIsSimulating] = useState(false)

  // Debounced values for heavy calculation
  const [debouncedSL, setDebouncedSL] = useState(0)
  const [debouncedTP, setDebouncedTP] = useState(0)
  const [debouncedBE, setDebouncedBE] = useState(0)

  // Debounce effect
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSL(simulatedSL)
      setDebouncedTP(simulatedTP)
      setDebouncedBE(simulatedBE)
    }, 300) // 300ms delay

    return () => {
      clearTimeout(handler)
    }
  }, [simulatedSL, simulatedTP, simulatedBE])

  const [analysisResults, setAnalysisResults] = useState({
    stats: null,
    histograms: { mae: [], mfe: [], efficiency: [] },
    scatterData: { winners: [], losers: [], profitable: [] },
    simulation: null,
    diagnostics: { missedOpps: [], dangerousWinners: [] },
    advanced: { optimizationCurve: [], mfeProbability: [] }
  })
  const [rrSimulationResults, setRrSimulationResults] = useState([])
  const [rrBaseSL, setRrBaseSL] = useState(0)
  const [isCalculating, setIsCalculating] = useState(false)

  // Worker Ref
  const workerRef = useRef(null)

  // Initialize Worker
  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/analysis.worker.js', import.meta.url))
    
    workerRef.current.onmessage = (e) => {
      // Handle both old and new format for safety, though we just updated worker
      const data = e.data
      if (data.type === 'MAE_MFE_ANALYSIS' || (!data.type && data.stats)) {
          setAnalysisResults(data.result || data)
          setIsCalculating(false)
      } else if (data.type === 'RR_SIMULATION') {
          setRrSimulationResults(data.result.scenarios || [])
          setRrBaseSL(data.result.baseSL || 0)
      }
    }

    return () => {
      workerRef.current.terminate()
    }
  }, [])

  const { stats, histograms, scatterData, simulation, diagnostics } = analysisResults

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
            
            // Try to find open time
            const openTimeStr = row['Open Time'] || row['Open time'] || row['Time'] || row['Date']
            let openTime = 0
            if (openTimeStr) {
                // Handle different date formats if needed, but new Date() usually works for standard formats
                // Replace / with - if needed for cross-browser compatibility, though usually fine
                const date = new Date(openTimeStr)
                if (!isNaN(date.getTime())) {
                    openTime = date.getTime()
                }
            }

            if (isNaN(mae) || isNaN(mfe)) return null

            return {
              ticket: row['Ticket'],
              mae: Math.abs(mae), // Ensure positive values for analysis
              mfe: Math.abs(mfe),
              profit: profit,
              type: row['Type'],
              symbol: row['Symbol'],
              openTime: openTime
            }
          })
          .filter(Boolean)

        setData(processed)
        // Reset results on new file
        setAnalysisResults({
          stats: null,
          histograms: { mae: [], mfe: [], efficiency: [] },
          scatterData: { winners: [], losers: [], profitable: [] },
          simulation: null,
          diagnostics: { missedOpps: [], dangerousWinners: [] },
          advanced: { optimizationCurve: [], mfeProbability: [] }
        })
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

  // Send data to worker
  useEffect(() => {
    if (filteredData.length === 0) return

    setIsCalculating(true)
    workerRef.current.postMessage({
      type: 'MAE_MFE_ANALYSIS',
      payload: {
        filteredData,
        isSimulating,
        simulatedSL: debouncedSL,
        simulatedTP: debouncedTP,
        simulatedBE: debouncedBE
      }
    })
  }, [filteredData, isSimulating, debouncedSL, debouncedTP, debouncedBE])

  // Trigger RR Simulation
  useEffect(() => {
      if (filteredData.length === 0) {
          setRrSimulationResults([])
          setRrBaseSL(0)
          return
      }
  
      workerRef.current.postMessage({
        type: 'RR_SIMULATION',
        payload: {
          filteredData,
          simulatedSL: debouncedSL
        }
      })
  }, [filteredData, debouncedSL])

  // Calculate all analysis data in a single pass
  // MOVED TO WORKER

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
            title={
              <Flex align="center" gap={2}>
                <Text>Laboratorio de Optimización (Simulador)</Text>
                {isCalculating && <Text fontSize="xs" color="blue.300" animation="pulse 1s infinite">(Calculando...)</Text>}
              </Flex>
            }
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

                <Box flex={1} minW="200px">
                  <Text mb={2} fontSize="sm" color="gray.400">Break Even Trigger (Activar BE)</Text>
                  <Flex align="center" gap={4}>
                    <input 
                      type="range"
                      min="0"
                      max={Math.ceil(stats?.maxMfe || 100)}
                      step="0.1"
                      value={simulatedBE}
                      onChange={(e) => {
                        setSimulatedBE(parseFloat(e.target.value))
                        setIsSimulating(true)
                      }}
                      style={{
                        width: '100%',
                        cursor: 'pointer',
                        accentColor: '#3b82f6'
                      }}
                    />
                    <Text w="60px" textAlign="right" fontWeight="bold">{simulatedBE.toFixed(1)}</Text>
                  </Flex>
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    Si MFE supera esto, el Stop se mueve a 0.
                  </Text>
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
                <Text color="gray.400" fontSize="sm">Tiempo Promedio Entre Trades</Text>
                <Text color="purple.300" fontSize="2xl" fontWeight="bold">{formatDuration(stats?.avgTimeBetweenTrades)}</Text>
                <Text color="gray.500" fontSize="xs">Frecuencia Operativa</Text>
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
            <Card>
              <Box>
                <Text color="gray.400" fontSize="sm">Ratio de Captura</Text>
                <Text color={stats?.captureRatio > 0 ? "green.300" : "red.300"} fontSize="2xl" fontWeight="bold">
                  {stats?.captureRatio.toFixed(1)}%
                </Text>
                <Text color="gray.500" fontSize="xs">Net Profit / Suma MFE</Text>
              </Box>
            </Card>
          </SimpleGrid>

          {/* Time Frequency Chart */}
          {histograms?.timeDistribution && (
              <Card title="Distribución de Frecuencia Operativa" right={<TooltipIcon text="Muestra cuánto tiempo pasa entre una operación y la siguiente. Ayuda a entender si operas en ráfagas o de forma espaciada." />}>
                  <Box height="300px" width="100%">
                      <ResponsiveContainer>
                          <BarChart data={histograms.timeDistribution} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                              <XAxis dataKey="label" stroke="#9ca3af" fontSize={12} />
                              <YAxis stroke="#9ca3af" fontSize={12} />
                              <Tooltip 
                                  contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px' }}
                                  itemStyle={{ color: '#fff' }}
                                  cursor={{ fill: 'rgba(255, 255, 255, 0.1)' }}
                              />
                              <Bar dataKey="count" name="Cantidad de Trades" radius={[4, 4, 0, 0]}>
                                  {histograms.timeDistribution.map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={entry.fill} />
                                  ))}
                              </Bar>
                          </BarChart>
                      </ResponsiveContainer>
                  </Box>
              </Card>
          )}

          {/* RR Analysis Section */}
          <Card 
              title={
                  <Flex align="center" gap={2}>
                      <Icon as={FaBalanceScale} color="orange.400" />
                      <Text>Análisis de Ratios Risk:Reward</Text>
                  </Flex>
              }
              right={<TooltipIcon text="Simulación de diferentes ratios Riesgo:Beneficio basado en el Stop Loss (MAE Limit) seleccionado arriba o estimado automáticamente si es 0." />}
          >
              {rrSimulationResults.length > 0 ? (
                <Box>
                    <Text fontSize="xs" color="gray.400" mb={2}>
                        Base Risk (1R): <Text as="span" color="white" fontWeight="bold">{formatCurrency(rrBaseSL)}</Text> 
                        {debouncedSL <= 0 && " (Estimado basado en MAE promedio de pérdidas)"}
                    </Text>
                    <Box overflowX="auto">
                        <Table.Root size="sm" striped>
                            <Table.Header>
                                <Table.Row>
                                    <Table.ColumnHeader color="gray.400">Ratio (RR)</Table.ColumnHeader>
                                    <Table.ColumnHeader color="gray.400" isNumeric>TP Objetivo</Table.ColumnHeader>
                                    <Table.ColumnHeader color="gray.400" isNumeric>Win Rate</Table.ColumnHeader>
                                    <Table.ColumnHeader color="gray.400" isNumeric>Profit Total</Table.ColumnHeader>
                                    <Table.ColumnHeader color="gray.400" isNumeric>Trades (W/L)</Table.ColumnHeader>
                                </Table.Row>
                            </Table.Header>
                            <Table.Body>
                                {rrSimulationResults.map(sim => (
                                    <Table.Row key={sim.rr} bg={sim.rr === 1 ? 'whiteAlpha.100' : undefined}>
                                        <Table.Cell color="white" fontWeight={sim.rr === 1 ? 'bold' : 'normal'}>1:{sim.rr}</Table.Cell>
                                        <Table.Cell color="gray.300" isNumeric>{formatCurrency(sim.tp)}</Table.Cell>
                                        <Table.Cell color={sim.winRate > 50 ? "green.300" : "white"} isNumeric>{sim.winRate.toFixed(1)}%</Table.Cell>
                                        <Table.Cell color={sim.totalProfit > 0 ? "green.400" : "red.400"} fontWeight="bold" isNumeric>{formatCurrency(sim.totalProfit)}</Table.Cell>
                                        <Table.Cell color="gray.400" isNumeric>{sim.wins} / {sim.losses}</Table.Cell>
                                    </Table.Row>
                                ))}
                            </Table.Body>
                        </Table.Root>
                    </Box>
                </Box>
              ) : (
                <Flex direction="column" align="center" justify="center" p={8} gap={4}>
                    <Icon as={FaBalanceScale} boxSize={10} color="gray.600" />
                    <Text color="gray.400" textAlign="center">
                        Cargando análisis o datos insuficientes...
                    </Text>
                </Flex>
              )}
          </Card>

          {/* Advanced Analysis Section */}
          {analysisResults.advanced && analysisResults.advanced.optimizationCurve && analysisResults.advanced.optimizationCurve.length > 0 && (
            <>
                <Heading size="md" color="white" mt={4} display="flex" alignItems="center" gap={2}>
                    <Icon as={FaChartLine} color="cyan.400" /> Análisis Avanzado (Deep Dive)
                </Heading>

                <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
                    <Card 
                        title="Curva de Optimización de Stop Loss" 
                        right={<TooltipIcon text="Muestra cómo cambiaría tu Profit Total (Eje Y) si hubieras usado diferentes límites de MAE/Stop Loss (Eje X). El pico de la curva indica tu Stop Loss matemáticamente óptimo." />}
                    >
                        <Box h="300px" mt={4}>
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={analysisResults.advanced.optimizationCurve}>
                                    <defs>
                                        <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#2b2f3f" />
                                    <XAxis 
                                        dataKey="sl" 
                                        tick={{ fontSize: 10, fill: '#9ca3af' }} 
                                        stroke="#2b2f3f" 
                                        label={{ value: 'MAE Limit (Stop Loss)', position: 'bottom', offset: 0, fill: '#9ca3af', fontSize: 12 }}
                                    />
                                    <YAxis 
                                        tick={{ fontSize: 10, fill: '#9ca3af' }} 
                                        stroke="#2b2f3f"
                                        tickFormatter={(value) => `$${value}`}
                                    />
                                    <Tooltip 
                                        contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                                        formatter={(value) => [formatCurrency(value), 'Profit Simulado']}
                                        labelFormatter={(label) => `SL: ${label}`}
                                    />
                                    <Area 
                                        type="monotone" 
                                        dataKey="profit" 
                                        stroke="#3b82f6" 
                                        fillOpacity={1} 
                                        fill="url(#colorProfit)" 
                                        strokeWidth={2}
                                    />
                                    {/* Mark current profit */}
                                    <ReferenceLine y={stats?.totalProfit} stroke="#22c55e" strokeDasharray="3 3" label={{ position: 'right', value: 'Actual', fill: '#22c55e', fontSize: 10 }} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </Box>
                    </Card>

                    <Card 
                        title="Probabilidad de MFE (Survival Curve)" 
                        right={<TooltipIcon text="Muestra la probabilidad (Eje Y) de que un trade alcance cierto nivel de ganancia/MFE (Eje X). Úsalo para establecer Take Profits realistas. (Ej: Si el 80% de trades llegan a $50, es un objetivo seguro)." />}
                    >
                        <Box h="300px" mt={4}>
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={analysisResults.advanced.mfeProbability}>
                                    <defs>
                                        <linearGradient id="colorProb" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#2b2f3f" />
                                    <XAxis 
                                        dataKey="mfe" 
                                        tick={{ fontSize: 10, fill: '#9ca3af' }} 
                                        stroke="#2b2f3f" 
                                        label={{ value: 'MFE (Ganancia Potencial)', position: 'bottom', offset: 0, fill: '#9ca3af', fontSize: 12 }}
                                    />
                                    <YAxis 
                                        tick={{ fontSize: 10, fill: '#9ca3af' }} 
                                        stroke="#2b2f3f"
                                        domain={[0, 100]}
                                        unit="%"
                                    />
                                    <Tooltip 
                                        contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                                        formatter={(value) => [`${value}%`, 'Probabilidad']}
                                        labelFormatter={(label) => `MFE >= ${label}`}
                                    />
                                    <Area 
                                        type="monotone" 
                                        dataKey="probability" 
                                        stroke="#8b5cf6" 
                                        fillOpacity={1} 
                                        fill="url(#colorProb)" 
                                        strokeWidth={2}
                                    />
                                    <ReferenceLine y={50} stroke="#6b7280" strokeDasharray="3 3" label={{ position: 'insideTopLeft', value: '50% Prob.', fill: '#6b7280', fontSize: 10 }} />
                                    <ReferenceLine y={80} stroke="#6b7280" strokeDasharray="3 3" label={{ position: 'insideTopLeft', value: '80% Prob.', fill: '#6b7280', fontSize: 10 }} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </Box>
                    </Card>
                </SimpleGrid>
            </>
          )}

          {/* Diagnostics Section */}
          <Heading size="md" color="white" mt={4} display="flex" alignItems="center" gap={2}>
            <Icon as={FaStethoscope} color="purple.400" /> Diagnóstico de Calidad
          </Heading>

          <SimpleGrid columns={{ base: 1, lg: 3 }} gap={6}>
            <Card 
                title="Calidad de Entrada (Sniper Score)" 
                right={<TooltipIcon text="Mide qué tanto 'sufrimiento' (MAE) tuviste vs el potencial (MFE). >80% es una entrada perfecta (Sniper). <50% es una entrada peligrosa." />}
            >
                <Box h="250px" mt={4}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={histograms.efficiency} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" stroke="#2b2f3f" horizontal={true} vertical={false} />
                            <XAxis type="number" hide />
                            <YAxis dataKey="range" type="category" width={100} tick={{ fontSize: 10, fill: '#9ca3af' }} />
                            <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }} />
                            <Bar dataKey="count" name="Trades" radius={[0, 4, 4, 0]}>
                                {histograms.efficiency.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </Box>
            </Card>

            <Card 
                title="Top 5: Oportunidades Perdidas" 
                right={<TooltipIcon text="Trades que perdieron dinero (Loss) pero tuvieron un gran MFE (fueron ganando mucho). Señal de que tu Take Profit o Trailing Stop falló." />}
            >
                <Table.Root size="sm" striped>
                    <Table.Header>
                        <Table.Row>
                            <Table.ColumnHeader color="gray.400">Ticket</Table.ColumnHeader>
                            <Table.ColumnHeader color="gray.400" isNumeric>MFE (Max)</Table.ColumnHeader>
                            <Table.ColumnHeader color="gray.400" isNumeric>Realizado</Table.ColumnHeader>
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {diagnostics.missedOpps.map(t => (
                            <Table.Row key={t.ticket}>
                                <Table.Cell color="white">{t.ticket}</Table.Cell>
                                <Table.Cell color="green.300" fontWeight="bold" isNumeric>{formatCurrency(t.mfe)}</Table.Cell>
                                <Table.Cell color="red.400" isNumeric>{formatCurrency(t.profit)}</Table.Cell>
                            </Table.Row>
                        ))}
                        {diagnostics.missedOpps.length === 0 && (
                            <Table.Row>
                                <Table.Cell colSpan={3} textAlign="center" color="gray.500">Sin datos</Table.Cell>
                            </Table.Row>
                        )}
                    </Table.Body>
                </Table.Root>
            </Card>

            <Card 
                title="Top 5: Ganadores Peligrosos" 
                right={<TooltipIcon text="Trades que ganaron dinero pero estuvieron a punto de tocar Stop Loss (MAE muy alto). Señal de suerte o riesgo excesivo." />}
            >
                <Table.Root size="sm" striped>
                    <Table.Header>
                        <Table.Row>
                            <Table.ColumnHeader color="gray.400">Ticket</Table.ColumnHeader>
                            <Table.ColumnHeader color="gray.400" isNumeric>MAE (Risk)</Table.ColumnHeader>
                            <Table.ColumnHeader color="gray.400" isNumeric>Realizado</Table.ColumnHeader>
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {diagnostics.dangerousWinners.map(t => (
                            <Table.Row key={t.ticket}>
                                <Table.Cell color="white">{t.ticket}</Table.Cell>
                                <Table.Cell color="red.300" fontWeight="bold" isNumeric>-{formatCurrency(t.mae)}</Table.Cell>
                                <Table.Cell color="green.400" isNumeric>{formatCurrency(t.profit)}</Table.Cell>
                            </Table.Row>
                        ))}
                         {diagnostics.dangerousWinners.length === 0 && (
                            <Table.Row>
                                <Table.Cell colSpan={3} textAlign="center" color="gray.500">Sin datos</Table.Cell>
                            </Table.Row>
                        )}
                    </Table.Body>
                </Table.Root>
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
