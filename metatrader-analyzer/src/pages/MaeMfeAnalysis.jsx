import React, { useState, useMemo, useRef, useEffect } from 'react'
import Papa from 'papaparse'
import Card from '../components/ui/Card'
import TooltipIcon from '../components/ui/TooltipIcon'
import { Box, Button, Flex, Heading, Icon, NativeSelect, SimpleGrid, Text, Table, Tabs } from '@chakra-ui/react'
import { FaUpload, FaFlask, FaStethoscope, FaBalanceScale, FaChartLine, FaClock, FaLightbulb, FaExclamationTriangle, FaDice } from 'react-icons/fa'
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

import { EChartsEquityCurve } from '../components/charts/EChartsEquityCurve'
import { EChartsMaeMfeScatter } from '../components/charts/EChartsMaeMfeScatter'
import { EChartsOptimizationArea } from '../components/charts/EChartsOptimizationArea'
import EChartsTimeDistribution from '../components/charts/EChartsTimeDistribution'
import { EChartsBarChart } from '../components/charts/EChartsBarChart'
import { EChartsProbabilityChart } from '../components/charts/EChartsProbabilityChart'
import EChartsEfficiencyScatter from '../components/charts/EChartsEfficiencyScatter'
import { EChartsHeatmap } from '../components/charts/EChartsHeatmap'
import { EChartsUnderwater } from '../components/charts/EChartsUnderwater'
import { EChartsOptimizationMatrix } from '../components/charts/EChartsOptimizationMatrix'
import { EChartsClusterScatter } from '../components/charts/EChartsClusterScatter'
import { EChartsDurationAnalysis } from '../components/charts/EChartsDurationAnalysis'
import { EChartsOutlierAnalysis } from '../components/charts/EChartsOutlierAnalysis'
import { EChartsMonteCarloLines } from '../components/charts/EChartsMonteCarloLines'
import ComparisonMode from '../components/ComparisonMode'

export default function MaeMfeAnalysis() {
  const [data, setData] = useState([])
  const [fileName, setFileName] = useState('')
  const [filterSymbol, setFilterSymbol] = useState('All')
  const [filterType, setFilterType] = useState('All')
  
  // Optimization Matrix State
  const [optimizationMatrix, setOptimizationMatrix] = useState(null)
  const [isOptimizing, setIsOptimizing] = useState(false)

  // Clustering State
  const [clusterData, setClusterData] = useState(null)
  const [isClustering, setIsClustering] = useState(false)

  // Duration Analysis State
  const [durationData, setDurationData] = useState(null)
  const [isDurationAnalyzing, setIsDurationAnalyzing] = useState(false)

  // Smart Insights State
  const [smartInsights, setSmartInsights] = useState([])
  const [isAnalyzingInsights, setIsAnalyzingInsights] = useState(false)

  // Anomaly Detection State
  const [anomalyData, setAnomalyData] = useState(null)
  const [isAnalyzingAnomalies, setIsAnalyzingAnomalies] = useState(false)

  // Monte Carlo State
  const [monteCarloData, setMonteCarloData] = useState(null)
  const [isMonteCarloRunning, setIsMonteCarloRunning] = useState(false)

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
    advanced: { optimizationCurve: [], mfeProbability: [] },
    equityCurve: [],
    durationStats: null,
    heatmap: null,
    monteCarlo: null
  })
  const [rrSimulationResults, setRrSimulationResults] = useState([])
  const [rrBaseSL, setRrBaseSL] = useState(0)
  const [isCalculating, setIsCalculating] = useState(false)

  // Worker Ref
  const workerRef = useRef(null)

  // Initialize Worker
  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/analysis.worker.js', import.meta.url), { type: 'module' })
    
    workerRef.current.onmessage = (e) => {
      // Handle both old and new format for safety, though we just updated worker
      const data = e.data
      
      if (data.success === false) {
          console.error("Analysis Worker Error:", data.error)
          setIsCalculating(false)
          return
      }

      if (data.type === 'MAE_MFE_ANALYSIS' || (!data.type && data.stats)) {
          const result = data.result || data
          // Ensure we have valid data before updating state
          if (result && (result.stats || result.histograms)) {
              setAnalysisResults(result)
          }
          setIsCalculating(false)
      } else if (data.type === 'OPTIMIZATION_MATRIX_RESULT') {
          setOptimizationMatrix(data.result)
          setIsOptimizing(false)
      } else if (data.type === 'KMEANS_RESULT') {
          setClusterData(data.result)
          setIsClustering(false)
      } else if (data.type === 'DURATION_ANALYSIS_RESULT') {
          setDurationData(data.result)
          setIsDurationAnalyzing(false)
      } else if (data.type === 'SMART_INSIGHTS_RESULT') {
          setSmartInsights(data.result.insights || [])
          setIsAnalyzingInsights(false)
      } else if (data.type === 'ANOMALY_DETECTION_RESULT') {
          setAnomalyData(data.result)
          setIsAnalyzingAnomalies(false)
      } else if (data.type === 'MONTE_CARLO') {
          setMonteCarloData(data.result)
          setIsMonteCarloRunning(false)
      } else if (data.type === 'RR_SIMULATION_RESULT') {
          setRrSimulationResults(data.result.scenarios || [])
          setRrBaseSL(data.result.baseSL || 0)
          setIsCalculating(false)
      } else if (data.type === 'COMPARISON_ANALYSIS_RESULT') {
          // This message is handled inside ComparisonMode via the same workerRef if attached,
          // OR we can dispatch a custom event, OR pass it down.
          // Since ComparisonMode listens to the workerRef (if implemented there), we might duplicate logic.
          // Actually, in my ComparisonMode implementation I added a listener to workerRef.
          // BUT, worker.onmessage is a single handler. Overwriting it here works, but inside ComparisonMode it would overwrite this one!
          // FIX: We need to handle it HERE and pass data to window or event.
          // Since ComparisonMode is a child, we can't easily pass props down into the route if this was routed, 
          // but here it is a component.
          // Let's dispatch a window event that ComparisonMode can listen to.
          window.dispatchEvent(new CustomEvent('comparison-result', { detail: data }))
      }
    }

    // Expose comparison runner
    window.runComparison = (dataA, dataB) => {
        workerRef.current.postMessage({
            type: 'RUN_COMPARISON_ANALYSIS',
            payload: { dataA, dataB }
        })
    }

    return () => {
      workerRef.current.terminate()
      delete window.runComparison
    }
  }, [])

  // Run Optimization Matrix
  const runOptimization = () => {
    if (!data || data.length === 0) return
    setIsOptimizing(true)
    
    // Determine reasonable ranges based on data
    const maxMae = Math.max(...data.map(d => d.mae), 0) || 100
    const maxMfe = Math.max(...data.map(d => d.mfe), 0) || 200
    
    const rangeSL = { min: 10, max: Math.min(maxMae * 1.5, 500) }
    const rangeTP = { min: 10, max: Math.min(maxMfe * 1.5, 1000) }

    workerRef.current.postMessage({
        type: 'RUN_OPTIMIZATION_MATRIX',
        payload: {
            filteredData: filteredData,
            rangeSL,
            rangeTP,
            steps: 25 // 25x25 grid
        }
    })
  }

  // Run Clustering
  const runClustering = () => {
    if (!filteredData || filteredData.length === 0) return
    setIsClustering(true)
    workerRef.current.postMessage({
        type: 'RUN_KMEANS_CLUSTERING',
        payload: {
            filteredData: filteredData,
            k: 4
        }
    })
  }

  // Run Duration Analysis
  const runDurationAnalysis = () => {
    if (!filteredData || filteredData.length === 0) return
    setIsDurationAnalyzing(true)
    workerRef.current.postMessage({
        type: 'RUN_DURATION_ANALYSIS',
        payload: {
            filteredData: filteredData
        }
    })
  }

  // Run Smart Insights
  const runSmartInsights = () => {
    if (!filteredData || filteredData.length === 0) return
    setIsAnalyzingInsights(true)
    workerRef.current.postMessage({
        type: 'RUN_SMART_INSIGHTS',
        payload: { filteredData }
    })
  }

  // Run Anomaly Detection
  const runAnomalyDetection = () => {
    if (!filteredData || filteredData.length === 0) return
    setIsAnalyzingAnomalies(true)
    workerRef.current.postMessage({
        type: 'RUN_ANOMALY_DETECTION',
        payload: { filteredData }
    })
  }

  // Run Monte Carlo
  const runMonteCarlo = () => {
    if (!filteredData || filteredData.length === 0) return
    setIsMonteCarloRunning(true)
    workerRef.current.postMessage({
        type: 'MONTE_CARLO',
        payload: { 
            trades: filteredData,
            numSims: 50 // Keep it light for browser
        }
    })
  }

  const { stats, histograms, scatterData, simulation, diagnostics, equityCurve, durationStats, heatmap, monteCarlo } = analysisResults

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

            // Try to find close time
            const closeTimeStr = row['Close Time'] || row['Close time']
            let closeTime = 0
            if (closeTimeStr) {
                const date = new Date(closeTimeStr)
                if (!isNaN(date.getTime())) {
                    closeTime = date.getTime()
                }
            }

            let duration = 0
            if (closeTime > openTime) {
                duration = closeTime - openTime
            }

            if (isNaN(mae) || isNaN(mfe)) return null

            return {
              ticket: row['Ticket'],
              mae: Math.abs(mae), // Ensure positive values for analysis
              mfe: Math.abs(mfe),
              profit: profit,
              type: row['Type'],
              symbol: row['Symbol'],
              openTime: openTime,
              closeTime: closeTime,
              duration: duration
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
          equityCurve: [],
          durationStats: null,
          diagnostics: { missedOpps: [], dangerousWinners: [] },
          advanced: { optimizationCurve: [], mfeProbability: [] },
          heatmap: null,
          monteCarlo: null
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
      <Tabs.Root defaultValue="single" variant="line">
        <Tabs.List mb={6}>
          <Tabs.Trigger value="single">Análisis Individual</Tabs.Trigger>
          <Tabs.Trigger value="comparison">Comparativa A/B (Testing)</Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="single">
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

          {/* Smart Insights (AI) */}
          <Card
              title={
                  <Flex align="center" gap={2}>
                      <Icon as={FaLightbulb} color="yellow.400" />
                      <Text>Smart Insights (AI Assistant)</Text>
                  </Flex>
              }
              right={
                  <Flex gap={2} align="center">
                    <Button
                        size="xs"
                        colorScheme={isAnalyzingInsights ? "gray" : "yellow"}
                        variant="solid"
                        isLoading={isAnalyzingInsights}
                        loadingText="Analizando..."
                        onClick={runSmartInsights}
                        leftIcon={<Icon as={FaLightbulb} />}
                        color="black"
                    >
                        Generar Recomendaciones
                    </Button>
                    <TooltipIcon text="Genera consejos personalizados basados en el análisis estadístico de tus patrones de error y acierto." />
                  </Flex>
              }
          >
              {smartInsights.length > 0 ? (
                  <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                      {smartInsights.map((insight, idx) => (
                          <Box key={idx} bg="gray.900" p={4} borderRadius="md" borderLeft="4px solid" borderColor={insight.impact === 'High' ? 'red.400' : insight.impact === 'Medium' ? 'yellow.400' : 'blue.400'}>
                              <Flex align="center" gap={2} mb={1}>
                                  <Text fontWeight="bold" color="white">{insight.title}</Text>
                                  {insight.impact === 'High' && <Text fontSize="xs" bg="red.900" color="red.200" px={2} borderRadius="full">ALTO IMPACTO</Text>}
                              </Flex>
                              <Text color="gray.400" fontSize="sm">{insight.description}</Text>
                          </Box>
                      ))}
                  </SimpleGrid>
              ) : (
                  <Flex direction="column" align="center" justify="center" p={6} bg="gray.900" borderRadius="md" borderStyle="dashed" borderWidth="1px" borderColor="gray.700">
                      <Icon as={FaLightbulb} boxSize={8} color="yellow.500" opacity={0.5} mb={2} />
                      <Text color="gray.500" textAlign="center" fontSize="sm">
                          Haz clic en "Generar Recomendaciones" para que la IA analice tus patrones.
                      </Text>
                  </Flex>
              )}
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
            <Card>
              <Box>
                <Text color="gray.400" fontSize="sm">SQN (System Quality)</Text>
                <Text color={stats?.sqn > 2.5 ? "green.300" : stats?.sqn > 1.6 ? "yellow.300" : "red.300"} fontSize="2xl" fontWeight="bold">
                  {stats?.sqn?.toFixed(2) || 'N/A'}
                </Text>
                <Text color="gray.500" fontSize="xs">Expectancy * Sqrt(N)</Text>
              </Box>
            </Card>
            {durationStats?.hasDuration && (
                <Card>
                  <Box>
                    <Text color="gray.400" fontSize="sm">Duración (Win vs Loss)</Text>
                    <Text color="white" fontSize="lg" fontWeight="bold">
                      {formatDuration(durationStats.avgDurationWinners)}
                    </Text>
                    <Text color="red.300" fontSize="xs">
                      Loss: {formatDuration(durationStats.avgDurationLosers)}
                    </Text>
                  </Box>
                </Card>
            )}
          </SimpleGrid>

          {/* Equity Curve */}
          {equityCurve && equityCurve.length > 0 && (
            <>
              <Card 
                  title={
                      <Flex align="center" gap={2}>
                          <Icon as={FaChartLine} color="green.400" />
                          <Text>Curva de Equidad (Equity Curve)</Text>
                      </Flex>
                  }
                  right={<TooltipIcon text="Evolución acumulada del Profit/Loss trade a trade." />}
              >
                  <Box mt={4}>
                      <EChartsEquityCurve data={equityCurve} />
                  </Box>
              </Card>

              {/* Drawdown Chart */}
              <Card 
                  title={
                      <Flex align="center" gap={2}>
                          <Icon as={FaChartLine} color="red.400" />
                          <Text>Análisis de Drawdown (Underwater Chart)</Text>
                      </Flex>
                  }
                  right={<TooltipIcon text="Porcentaje de caída desde el máximo histórico de la cuenta en cada momento." />}
              >
                  <Box mt={4}>
                      <EChartsUnderwater data={equityCurve} />
                  </Box>
              </Card>
            </>
          )}

          {/* Monte Carlo Simulation */}
          {monteCarlo && (
             <Card 
                title={
                    <Flex align="center" gap={2}>
                        <Icon as={FaFlask} color="purple.400" />
                        <Text>Simulación de Montecarlo (1000 iteraciones)</Text>
                    </Flex>
                }
                right={<TooltipIcon text="Simulación de 1000 escenarios aleatorios (barajando tus trades) para estimar el riesgo de ruina y drawdowns probables." />}
             >
                <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} mt={4}>
                    <Box bg="gray.900" p={4} borderRadius="md">
                         <Text color="gray.400" fontSize="sm">Peor Caso Drawdown (95%)</Text>
                         <Text color="red.400" fontSize="2xl" fontWeight="bold">-{formatCurrency(monteCarlo.worstCaseDD)}</Text>
                         <Text color="gray.500" fontSize="xs">Tienes un 5% de probabilidad de sufrir esto o peor.</Text>
                    </Box>
                    <Box bg="gray.900" p={4} borderRadius="md">
                         <Text color="gray.400" fontSize="sm">Drawdown Mediano</Text>
                         <Text color="yellow.400" fontSize="2xl" fontWeight="bold">-{formatCurrency(monteCarlo.medianDD)}</Text>
                         <Text color="gray.500" fontSize="xs">Lo más probable en un escenario aleatorio.</Text>
                    </Box>
                    <Box bg="gray.900" p={4} borderRadius="md">
                         <Text color="gray.400" fontSize="sm">Mejor Caso Drawdown (5%)</Text>
                         <Text color="green.400" fontSize="2xl" fontWeight="bold">-{formatCurrency(monteCarlo.bestCaseDD)}</Text>
                         <Text color="gray.500" fontSize="xs">En el mejor de los casos (suerte).</Text>
                    </Box>
                </SimpleGrid>
             </Card>
          )}

          {/* Optimization Matrix (AI) */}
          <Card 
              title={
                  <Flex align="center" gap={2}>
                      <Icon as={FaChartLine} color="purple.400" />
                      <Text>Matriz de Optimización 2D (AI Search)</Text>
                  </Flex>
              }
              right={
                  <Flex gap={2} align="center">
                    <Button 
                        size="xs" 
                        colorScheme={isOptimizing ? "gray" : "purple"} 
                        isLoading={isOptimizing}
                        loadingText="Calculando..."
                        onClick={runOptimization}
                        leftIcon={<Icon as={FaFlask} />}
                    >
                        Ejecutar Grid Search
                    </Button>
                    <TooltipIcon text="Ejecuta una búsqueda exhaustiva (Grid Search) simulando miles de combinaciones de SL y TP para encontrar la 'Zona Caliente' de máxima rentabilidad." />
                  </Flex>
              }
          >
              {optimizationMatrix ? (
                  <Box>
                      <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} mb={4}>
                        <Box bg="gray.900" p={3} borderRadius="md" borderLeft="4px solid" borderColor="purple.500">
                            <Text color="gray.400" fontSize="xs">Mejor Configuración (Max Profit)</Text>
                            <Text color="white" fontWeight="bold">SL: {optimizationMatrix.bestSL} | TP: {optimizationMatrix.bestTP}</Text>
                        </Box>
                        <Box bg="gray.900" p={3} borderRadius="md" borderLeft="4px solid" borderColor="green.500">
                            <Text color="gray.400" fontSize="xs">Profit Potencial</Text>
                            <Text color="green.400" fontWeight="bold">{formatCurrency(optimizationMatrix.maxProfit)}</Text>
                        </Box>
                        <Box bg="gray.900" p={3} borderRadius="md">
                            <Text color="gray.500" fontSize="xs" fontStyle="italic">
                                Basado en simulación histórica. No garantiza resultados futuros.
                            </Text>
                        </Box>
                      </SimpleGrid>
                      <Box height="500px">
                          <EChartsOptimizationMatrix data={optimizationMatrix} height="500px" />
                      </Box>
                  </Box>
              ) : (
                  <Flex direction="column" align="center" justify="center" p={10} bg="gray.900" borderRadius="md" borderStyle="dashed" borderWidth="1px" borderColor="gray.700">
                      <Icon as={FaFlask} boxSize={12} color="purple.500" opacity={0.5} mb={4} />
                      <Heading size="sm" color="gray.300" mb={2}>Optimización Inteligente</Heading>
                      <Text color="gray.500" textAlign="center" maxWidth="400px" mb={6}>
                          Descubre la configuración óptima de Stop Loss y Take Profit mediante un algoritmo de búsqueda masiva.
                      </Text>
                      <Button colorScheme="purple" onClick={runOptimization} leftIcon={<Icon as={FaFlask} />}>
                          Iniciar Análisis (Grid Search)
                      </Button>
                  </Flex>
              )}
          </Card>

          {/* Clustering Analysis */}
          <Card
              title={
                  <Flex align="center" gap={2}>
                      <Icon as={FaChartLine} color="blue.400" />
                      <Text>Clustering de Comportamiento (K-Means)</Text>
                  </Flex>
              }
              right={
                  <Flex gap={2} align="center">
                    <Button
                        size="xs"
                        colorScheme={isClustering ? "gray" : "blue"}
                        isLoading={isClustering}
                        loadingText="Agrupando..."
                        onClick={runClustering}
                        leftIcon={<Icon as={FaFlask} />}
                    >
                        Ejecutar Clustering
                    </Button>
                    <TooltipIcon text="Utiliza el algoritmo K-Means para agrupar automáticamente tus trades en 4 categorías según su perfil de MAE y MFE." />
                  </Flex>
              }
          >
              {clusterData ? (
                  <Box>
                      <Text color="gray.400" fontSize="sm" mb={4}>
                          Se han identificado 4 grupos de trades con comportamientos similares. Observa los centroides (puntos grandes) para entender el perfil promedio de cada grupo.
                      </Text>
                      <Box height="400px">
                          <EChartsClusterScatter data={clusterData} height="400px" />
                      </Box>
                  </Box>
              ) : (
                  <Flex direction="column" align="center" justify="center" p={10} bg="gray.900" borderRadius="md" borderStyle="dashed" borderWidth="1px" borderColor="gray.700">
                      <Icon as={FaChartLine} boxSize={12} color="blue.500" opacity={0.5} mb={4} />
                      <Heading size="sm" color="gray.300" mb={2}>Análisis de Clustering</Heading>
                      <Text color="gray.500" textAlign="center" maxWidth="400px" mb={6}>
                          Agrupa tus trades automáticamente para detectar patrones de comportamiento ocultos (ej. "Ganadores Suertudos" vs "Perdedores Rápidos").
                      </Text>
                      <Button colorScheme="blue" onClick={runClustering} leftIcon={<Icon as={FaFlask} />}>
                          Ejecutar Clustering
                      </Button>
                  </Flex>
              )}
          </Card>

          {/* Anomaly Detection (ML) */}
          <Card
              title={
                  <Flex align="center" gap={2}>
                      <Icon as={FaExclamationTriangle} color="red.500" />
                      <Text>Detección de Anomalías (Outlier Analysis)</Text>
                  </Flex>
              }
              right={
                  <Flex gap={2} align="center">
                    <Button
                        size="xs"
                        colorScheme={isAnalyzingAnomalies ? "gray" : "red"}
                        isLoading={isAnalyzingAnomalies}
                        loadingText="Detectando..."
                        onClick={runAnomalyDetection}
                        leftIcon={<Icon as={FaExclamationTriangle} />}
                    >
                        Detectar Anomalías (ML)
                    </Button>
                    <TooltipIcon text="Utiliza algoritmos de detección de outliers (basado en K-Means Distance) para encontrar trades con comportamiento estadísticamente extraño." />
                  </Flex>
              }
          >
              {anomalyData ? (
                  <Box>
                      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} mb={4}>
                          <Box bg="gray.900" p={3} borderRadius="md" borderLeft="4px solid" borderColor="red.500">
                              <Text color="gray.400" fontSize="xs">Anomalías Detectadas</Text>
                              <Flex align="baseline" gap={2}>
                                  <Text color="red.400" fontSize="xl" fontWeight="bold">
                                      {anomalyData.stats.count}
                                  </Text>
                                  <Text color="gray.500" fontSize="xs">
                                      ({((anomalyData.stats.count / filteredData.length) * 100).toFixed(1)}% del total)
                                  </Text>
                              </Flex>
                          </Box>
                          <Box bg="gray.900" p={3} borderRadius="md" borderLeft="4px solid" borderColor="blue.500">
                              <Text color="gray.400" fontSize="xs">Umbral de Rareza (Distance)</Text>
                              <Text color="blue.300" fontSize="xl" fontWeight="bold">
                                  {anomalyData.threshold.toFixed(4)}
                              </Text>
                              <Text color="gray.500" fontSize="xs">
                                  (Mean + 2.5σ)
                              </Text>
                          </Box>
                      </SimpleGrid>
                      
                      <Box height="400px" mb={4}>
                          <EChartsOutlierAnalysis data={anomalyData} height="400px" />
                      </Box>

                      {anomalyData.anomalies.length > 0 && (
                        <Box overflowX="auto">
                            <Heading size="xs" color="gray.400" mb={2}>Top 5 Anomalías Más Extremas</Heading>
                            <Table.Root size="sm" striped>
                                <Table.Header>
                                    <Table.Row>
                                        <Table.ColumnHeader color="gray.400">Ticket</Table.ColumnHeader>
                                        <Table.ColumnHeader color="gray.400" isNumeric>MAE</Table.ColumnHeader>
                                        <Table.ColumnHeader color="gray.400" isNumeric>MFE</Table.ColumnHeader>
                                        <Table.ColumnHeader color="gray.400" isNumeric>Rareza (Score)</Table.ColumnHeader>
                                    </Table.Row>
                                </Table.Header>
                                <Table.Body>
                                    {anomalyData.anomalies.slice(0, 5).map(t => (
                                        <Table.Row key={t.ticket}>
                                            <Table.Cell color="white">#{t.ticket}</Table.Cell>
                                            <Table.Cell color="red.300" isNumeric>{t.mae.toFixed(1)}</Table.Cell>
                                            <Table.Cell color="green.300" isNumeric>{t.mfe.toFixed(1)}</Table.Cell>
                                            <Table.Cell color="orange.300" fontWeight="bold" isNumeric>{t.dist.toFixed(4)}</Table.Cell>
                                        </Table.Row>
                                    ))}
                                </Table.Body>
                            </Table.Root>
                        </Box>
                      )}
                  </Box>
              ) : (
                  <Flex direction="column" align="center" justify="center" p={10} bg="gray.900" borderRadius="md" borderStyle="dashed" borderWidth="1px" borderColor="gray.700">
                      <Icon as={FaExclamationTriangle} boxSize={12} color="red.500" opacity={0.5} mb={4} />
                      <Heading size="sm" color="gray.300" mb={2}>Detección de Anomalías</Heading>
                      <Text color="gray.500" textAlign="center" maxWidth="400px" mb={6}>
                          Identifica automáticamente trades "raros" que se desvían significativamente del comportamiento normal de tu estrategia (Outliers).
                      </Text>
                      <Button colorScheme="red" onClick={runAnomalyDetection} leftIcon={<Icon as={FaExclamationTriangle} />}>
                          Ejecutar Detección (ML)
                      </Button>
                  </Flex>
              )}
          </Card>

          {/* Duration Analysis */}
          <Card
              title={
                  <Flex align="center" gap={2}>
                      <Icon as={FaClock} color="orange.400" />
                      <Text>Predicción de Duración (Time Impact)</Text>
                  </Flex>
              }
              right={
                  <Flex gap={2} align="center">
                    <Button
                        size="xs"
                        colorScheme={isDurationAnalyzing ? "gray" : "orange"}
                        isLoading={isDurationAnalyzing}
                        loadingText="Analizando..."
                        onClick={runDurationAnalysis}
                        leftIcon={<Icon as={FaFlask} />}
                    >
                        Ejecutar Análisis
                    </Button>
                    <TooltipIcon text="Analiza la correlación entre la duración del trade y su resultado (Profit/MAE). ¿Mantener trades abiertos aumenta el riesgo?" />
                  </Flex>
              }
          >
              {durationData ? (
                  <Box>
                      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} mb={4}>
                        <Box bg="gray.900" p={3} borderRadius="md" borderLeft="4px solid" borderColor="orange.500">
                            <Text color="gray.400" fontSize="xs">Correlación Duración vs MAE</Text>
                            <Text color={Math.abs(durationData.correlations.durationVsMae) > 0.5 ? "orange.400" : "white"} fontWeight="bold">
                                {durationData.correlations.durationVsMae?.toFixed(2) || 0} 
                                {Math.abs(durationData.correlations.durationVsMae) > 0.5 ? " (Alta)" : " (Baja)"}
                            </Text>
                        </Box>
                        <Box bg="gray.900" p={3} borderRadius="md" borderLeft="4px solid" borderColor="blue.500">
                            <Text color="gray.400" fontSize="xs">Correlación Duración vs Profit</Text>
                            <Text color={Math.abs(durationData.correlations.durationVsProfit) > 0.5 ? "blue.400" : "white"} fontWeight="bold">
                                {durationData.correlations.durationVsProfit?.toFixed(2) || 0}
                                {Math.abs(durationData.correlations.durationVsProfit) > 0.5 ? " (Alta)" : " (Baja)"}
                            </Text>
                        </Box>
                      </SimpleGrid>
                      <Box height="400px">
                          <EChartsDurationAnalysis data={durationData} height="400px" />
                      </Box>
                  </Box>
              ) : (
                  <Flex direction="column" align="center" justify="center" p={10} bg="gray.900" borderRadius="md" borderStyle="dashed" borderWidth="1px" borderColor="gray.700">
                      <Icon as={FaClock} boxSize={12} color="orange.500" opacity={0.5} mb={4} />
                      <Heading size="sm" color="gray.300" mb={2}>Impacto del Tiempo</Heading>
                      <Text color="gray.500" textAlign="center" maxWidth="400px" mb={6}>
                          Descubre si la "paciencia paga" o si los trades largos tienden a ser perdedores. Analiza WinRate y MAE por rangos de tiempo.
                      </Text>
                      <Button colorScheme="orange" onClick={runDurationAnalysis} leftIcon={<Icon as={FaFlask} />}>
                          Analizar Impacto de Duración
                      </Button>
                  </Flex>
              )}
          </Card>

          {/* Monte Carlo Simulation */}
          <Card
              title={
                  <Flex align="center" gap={2}>
                      <Icon as={FaDice} color="purple.400" />
                      <Text>Simulación de Monte Carlo (Robustez)</Text>
                  </Flex>
              }
              right={
                  <Flex gap={2} align="center">
                    <Button
                        size="xs"
                        colorScheme={isMonteCarloRunning ? "gray" : "purple"}
                        isLoading={isMonteCarloRunning}
                        loadingText="Simulando..."
                        onClick={runMonteCarlo}
                        leftIcon={<Icon as={FaDice} />}
                    >
                        Ejecutar Simulación
                    </Button>
                    <TooltipIcon text="Genera 50 curvas de equity aleatorias barajando tus trades. Ayuda a visualizar qué tan probable es sufrir un Drawdown peor que el histórico." />
                  </Flex>
              }
          >
              {monteCarloData ? (
                  <Box>
                      <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} mb={4}>
                        <Box bg="gray.900" p={3} borderRadius="md" borderLeft="4px solid" borderColor="red.500">
                            <Text color="gray.400" fontSize="xs">Max Drawdown (Peor Caso 95%)</Text>
                            <Text color="red.400" fontWeight="bold">-{formatCurrency(monteCarloData.stats.p95Dd)}</Text>
                        </Box>
                        <Box bg="gray.900" p={3} borderRadius="md" borderLeft="4px solid" borderColor="blue.500">
                            <Text color="gray.400" fontSize="xs">Max Drawdown (Mediana)</Text>
                            <Text color="white" fontWeight="bold">-{formatCurrency(monteCarloData.stats.medianDd)}</Text>
                        </Box>
                        <Box bg="gray.900" p={3} borderRadius="md" borderLeft="4px solid" borderColor="green.500">
                            <Text color="gray.400" fontSize="xs">Profit Final (Mediana)</Text>
                            <Text color="green.400" fontWeight="bold">{formatCurrency(monteCarloData.stats.medianProfit)}</Text>
                        </Box>
                      </SimpleGrid>
                      <Box height="400px">
                          <EChartsMonteCarloLines data={monteCarloData.chartData} height="400px" />
                      </Box>
                  </Box>
              ) : (
                  <Flex direction="column" align="center" justify="center" p={10} bg="gray.900" borderRadius="md" borderStyle="dashed" borderWidth="1px" borderColor="gray.700">
                      <Icon as={FaDice} boxSize={12} color="purple.500" opacity={0.5} mb={4} />
                      <Heading size="sm" color="gray.300" mb={2}>Simulación de Monte Carlo</Heading>
                      <Text color="gray.500" textAlign="center" maxWidth="400px" mb={6}>
                          ¿Tu estrategia es robusta o solo tuviste suerte con el orden de los trades? Baraja tus operaciones y descúbrelo.
                      </Text>
                      <Button colorScheme="purple" onClick={runMonteCarlo} leftIcon={<Icon as={FaDice} />}>
                          Ejecutar Simulación
                      </Button>
                  </Flex>
              )}
          </Card>

          {/* Time Frequency Chart */}
          {filteredData.length > 0 && (
             <>
                <EChartsTimeDistribution trades={filteredData} title="Distribución de Frecuencia Operativa" />
                
                {heatmap && (
                    <Card
                        title="Heatmap de Rendimiento (Día vs Hora)"
                        right={<TooltipIcon text="Muestra tu Profit acumulado por día de la semana y hora del día. Verde = Profit, Rojo = Loss." />}
                    >
                        <Box mt={4}>
                            <EChartsHeatmap data={heatmap} />
                        </Box>
                    </Card>
                )}
             </>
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
                    {/* Lightweight Charts Card removed as requested to use ECharts for everything */}

                    <Card 
                        title="Curva de Optimización de Stop Loss" 
                        right={<TooltipIcon text="Simulación de qué pasaría con tu Profit Neto si hubieras usado un Stop Loss fijo en diferentes niveles de MAE. El pico de la curva es el SL ideal histórico." />}
                    >
                        <Box h="300px" mt={4}>
                            <EChartsOptimizationArea data={analysisResults.advanced.optimizationCurve} />
                        </Box>
                    </Card>

                    <Card 
                        title="Probabilidad de MFE (Survival Curve)" 
                        right={<TooltipIcon text="Muestra la probabilidad (Eje Y) de que un trade alcance cierto nivel de ganancia/MFE (Eje X). Úsalo para establecer Take Profits realistas. (Ej: Si el 80% de trades llegan a $50, es un objetivo seguro)." />}
                    >
                        <Box h="300px" mt={4}>
                            <EChartsProbabilityChart data={analysisResults.advanced.mfeProbability} />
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
                    <EChartsBarChart data={histograms?.efficiency || []} layout="vertical" height="250px" />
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
                        {diagnostics?.missedOpps?.map(t => (
                            <Table.Row key={t.ticket}>
                                <Table.Cell color="white">{t.ticket}</Table.Cell>
                                <Table.Cell color="green.300" fontWeight="bold" isNumeric>{formatCurrency(t.mfe)}</Table.Cell>
                                <Table.Cell color="red.400" isNumeric>{formatCurrency(t.profit)}</Table.Cell>
                            </Table.Row>
                        ))}
                        {(!diagnostics?.missedOpps || diagnostics.missedOpps.length === 0) && (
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
                        {diagnostics?.dangerousWinners?.map(t => (
                            <Table.Row key={t.ticket}>
                                <Table.Cell color="white">{t.ticket}</Table.Cell>
                                <Table.Cell color="red.300" fontWeight="bold" isNumeric>-{formatCurrency(t.mae)}</Table.Cell>
                                <Table.Cell color="green.400" isNumeric>{formatCurrency(t.profit)}</Table.Cell>
                            </Table.Row>
                        ))}
                         {(!diagnostics?.dangerousWinners || diagnostics.dangerousWinners.length === 0) && (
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
                <EChartsBarChart data={histograms?.mae || []} color="#ef4444" />
              </Box>
            </Card>

            <Card 
              title="Distribución de MFE" 
              right={<TooltipIcon text="Muestra la frecuencia de las Excursiones Favorables Máximas (MFE). Indica el potencial máximo de ganancia alcanzado durante las operaciones. Útil para optimizar Take Profit." />}
            >
              <Box h="300px" mt={4}>
                <EChartsBarChart data={histograms?.mfe || []} color="#22c55e" />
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
                    <EChartsMaeMfeScatter data={filteredData} />
                </Box>
            </Card>

            <Card 
              title="Eficiencia de Salida (Profit vs MFE)" 
              right={<TooltipIcon text="Compara el beneficio realmente capturado (Profit) vs el máximo que estuvo disponible (MFE). Puntos cercanos a la línea diagonal indican alta eficiencia de salida (se capturó casi todo el movimiento)." />}
            >
                <Box h="400px" mt={4}>
                    <EChartsEfficiencyScatter data={scatterData?.profitable || []} maxMfe={stats?.maxMfe || 100} />
                </Box>
            </Card>
          </SimpleGrid>
        </Flex>
      )}
        </Tabs.Content>

        <Tabs.Content value="comparison">
            <ComparisonMode workerRef={workerRef} />
        </Tabs.Content>
      </Tabs.Root>
    </Box>
  )
}

