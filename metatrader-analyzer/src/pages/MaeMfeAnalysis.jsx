import React, { useState, useMemo, useRef, useEffect } from 'react'
import { Box, Flex, Text, SimpleGrid, VStack, HStack, Badge, Button, Icon, Heading, Table, NativeSelect } from '@chakra-ui/react'
import Card from '../components/ui/Card'
import Papa from 'papaparse'
import { EChartsMaeMfeScatter } from '../components/charts/EChartsMaeMfeScatter'
import EChartsEfficiencyScatter from '../components/charts/EChartsEfficiencyScatter'
import { EChartsOptimizationArea } from '../components/charts/EChartsOptimizationArea'
import EChartsTimeDistribution from '../components/charts/EChartsTimeDistribution'
import { EChartsBarChart } from '../components/charts/EChartsBarChart'
import { EChartsProbabilityChart } from '../components/charts/EChartsProbabilityChart'
import { EChartsHeatmap } from '../components/charts/EChartsHeatmap'
import { EChartsUnderwater } from '../components/charts/EChartsUnderwater'
import { EChartsOptimizationMatrix } from '../components/charts/EChartsOptimizationMatrix'
import { EChartsClusterScatter } from '../components/charts/EChartsClusterScatter'
import { EChartsDurationAnalysis } from '../components/charts/EChartsDurationAnalysis'
import { EChartsOutlierAnalysis } from '../components/charts/EChartsOutlierAnalysis'
import { EChartsMonteCarloLines } from '../components/charts/EChartsMonteCarloLines'
import { formatCurrency } from '../shared/config/format'
import PageHeader from '../components/ui/PageHeader'
import { motion } from 'framer-motion'
import { FaUpload, FaFlask, FaStethoscope, FaBalanceScale, FaChartLine, FaClock, FaLightbulb, FaExclamationTriangle, FaDice } from 'react-icons/fa'

const MotionBox = motion(Box)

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

// Section Header Component
const SectionHeader = ({ icon, title, description }) => (
    <Box mb={6} pb={4} borderBottom="1px solid" borderColor="gray.700">
        <HStack spacing={3} mb={1}>
            {icon}
            <Heading size="md" color="white">{title}</Heading>
        </HStack>
        {description && <Text fontSize="sm" color="gray.400" ml={9}>{description}</Text>}
    </Box>
)

// KPI Card Component
const KPICard = ({ label, value, subValue, color = 'white', icon, badge }) => (
    <MotionBox
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        p={5}
        bg="blackAlpha.400"
        borderRadius="xl"
        border="1px solid"
        borderColor="gray.700"
        transition="all 0.2s"
        _hover={{ borderColor: 'purple.500', transform: 'translateY(-2px)' }}
    >
        <VStack align="start" spacing={2}>
            <HStack justify="space-between" w="100%">
                <Text fontSize="xs" color="gray.400" fontWeight="medium">{label}</Text>
                {icon && <Box color={color}>{icon}</Box>}
            </HStack>
            <Text fontSize="2xl" fontWeight="bold" color={color} lineHeight="1">
                {value}
            </Text>
            {subValue && <Text fontSize="xs" color="gray.500">{subValue}</Text>}
            {badge && <Badge {...badge}>{badge.text}</Badge>}
        </VStack>
    </MotionBox>
)

// Empty State Component - moved inside to access fileInputRef
const EmptyState = ({ icon, title, description, button, onClick }) => (
    <MotionBox
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        p={10}
        bg="blackAlpha.300"
        borderRadius="2xl"
        border="2px dashed"
        borderColor="gray.600"
        textAlign="center"
    >
        <VStack spacing={4}>
            {icon}
            <Heading size="sm" color="gray.300">{title}</Heading>
            {description && <Text fontSize="sm" color="gray.500" maxW="300px">{description}</Text>}
            {button && (
                <Button colorScheme="purple" onClick={onClick} leftIcon={button.icon}>
                    {button.text}
                </Button>
            )}
        </VStack>
    </MotionBox>
)

// Analysis Card with Action Button
const AnalysisCard = ({ title, icon, action, children, actionLoading, actionText, actionIcon, empty }) => {
    if (empty) {
        return (
            <Card title={
                <HStack spacing={2}>
                    {icon}
                    <Text>{title}</Text>
                </HStack>
            }>
                {empty}
            </Card>
        )
    }

    return (
        <Card title={
            <HStack justify="space-between" w="100%">
                <HStack spacing={2}>
                    {icon}
                    <Text>{title}</Text>
                </HStack>
                {action && (
                    <Button
                        size="xs"
                        colorScheme="purple"
                        variant="subtle"
                        isLoading={actionLoading}
                        onClick={action}
                        leftIcon={actionIcon}
                    >
                        {actionText}
                    </Button>
                )}
            </HStack>
        }>
            {children}
        </Card>
    )
}

export default function MaeMfeAnalysis() {
    // Local data state for MAE/MFE specific CSV
    const [data, setData] = useState([])
    const [fileName, setFileName] = useState('')
    const [filterSymbol, setFilterSymbol] = useState('All')
    const [filterType, setFilterType] = useState('All')
    const fileInputRef = useRef(null)

    // Worker Ref
    const workerRef = useRef(null)
    const [isCalculating, setIsCalculating] = useState(false)

    // File Upload Handler
    const handleFileUpload = (e) => {
        const file = e.target.files[0]
        if (!file) return

        setFileName(file.name)
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            delimiter: ';',
            complete: (results) => {
                const processed = results.data
                    .map((row) => {
                        const mae = parseFloat(row['MAE ($)'])
                        const mfe = parseFloat(row['MFE ($)'])
                        const profit = parseFloat(row['Profit/Loss'])

                        const openTimeStr = row['Open Time'] || row['Open time'] || row['Time'] || row['Date']
                        let openTime = 0
                        if (openTimeStr) {
                            const date = new Date(openTimeStr)
                            if (!isNaN(date.getTime())) openTime = date.getTime()
                        }

                        const closeTimeStr = row['Close Time'] || row['Close time']
                        let closeTime = 0
                        if (closeTimeStr) {
                            const date = new Date(closeTimeStr)
                            if (!isNaN(date.getTime())) closeTime = date.getTime()
                        }

                        let duration = 0
                        if (closeTime > openTime) duration = closeTime - openTime

                        if (isNaN(mae) || isNaN(mfe)) return null

                        return {
                            ticket: row['Ticket'],
                            mae: Math.abs(mae),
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

    // Analysis State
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

    // Advanced Analysis State
    const [optimizationMatrix, setOptimizationMatrix] = useState(null)
    const [isOptimizing, setIsOptimizing] = useState(false)
    const [clusterData, setClusterData] = useState(null)
    const [isClustering, setIsClustering] = useState(false)
    const [durationData, setDurationData] = useState(null)
    const [isDurationAnalyzing, setIsDurationAnalyzing] = useState(false)
    const [smartInsights, setSmartInsights] = useState([])
    const [isAnalyzingInsights, setIsAnalyzingInsights] = useState(false)
    const [anomalyData, setAnomalyData] = useState(null)
    const [isAnalyzingAnomalies, setIsAnalyzingAnomalies] = useState(false)
    const [monteCarloData, setMonteCarloData] = useState(null)
    const [isMonteCarloRunning, setIsMonteCarloRunning] = useState(false)

    // Simulation State
    const [simulatedSL, setSimulatedSL] = useState(0)
    const [simulatedTP, setSimulatedTP] = useState(0)
    const [simulatedBE, setSimulatedBE] = useState(0)
    const [isSimulating, setIsSimulating] = useState(false)

    // Debounced values
    const [debouncedSL, setDebouncedSL] = useState(0)
    const [debouncedTP, setDebouncedTP] = useState(0)
    const [debouncedBE, setDebouncedBE] = useState(0)

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSL(simulatedSL)
            setDebouncedTP(simulatedTP)
            setDebouncedBE(simulatedBE)
        }, 300)
        return () => clearTimeout(handler)
    }, [simulatedSL, simulatedTP, simulatedBE])

    // Worker initialization
    useEffect(() => {
        workerRef.current = new Worker(new URL('../workers/analysis.worker.js', import.meta.url), { type: 'module' })

        workerRef.current.onmessage = (e) => {
            const msg = e.data

            if (msg.type === 'MAE_MFE_ANALYSIS' || (!msg.type && msg.stats)) {
                const result = msg.result || msg
                if (result && (result.stats || result.histograms)) {
                    setAnalysisResults(result)
                }
                setIsCalculating(false)
            } else if (msg.type === 'OPTIMIZATION_MATRIX_RESULT') {
                setOptimizationMatrix(msg.result)
                setIsOptimizing(false)
            } else if (msg.type === 'KMEANS_RESULT') {
                setClusterData(msg.result)
                setIsClustering(false)
            } else if (msg.type === 'DURATION_ANALYSIS_RESULT') {
                setDurationData(msg.result)
                setIsDurationAnalyzing(false)
            } else if (msg.type === 'SMART_INSIGHTS_RESULT') {
                setSmartInsights(msg.result.insights || [])
                setIsAnalyzingInsights(false)
            } else if (msg.type === 'ANOMALY_DETECTION_RESULT') {
                setAnomalyData(msg.result)
                setIsAnalyzingAnomalies(false)
            } else if (msg.type === 'MONTE_CARLO') {
                setMonteCarloData(msg.result)
                setIsMonteCarloRunning(false)
            }
        }

        return () => workerRef.current?.terminate()
    }, [])

    // Analysis actions
    const runOptimization = () => {
        if (!filteredData?.length) return
        setIsOptimizing(true)
        const maxMae = Math.max(...filteredData.map(d => d.mae), 0) || 100
        const maxMfe = Math.max(...filteredData.map(d => d.mfe), 0) || 200
        workerRef.current.postMessage({
            type: 'RUN_OPTIMIZATION_MATRIX',
            payload: { filteredData, rangeSL: { min: 10, max: Math.min(maxMae * 1.5, 500) }, rangeTP: { min: 10, max: Math.min(maxMfe * 1.5, 1000) }, steps: 25 }
        })
    }

    const runClustering = () => {
        if (!filteredData?.length) return
        setIsClustering(true)
        workerRef.current.postMessage({ type: 'RUN_KMEANS_CLUSTERING', payload: { filteredData, k: 4 } })
    }

    const runDurationAnalysis = () => {
        if (!filteredData?.length) return
        setIsDurationAnalyzing(true)
        workerRef.current.postMessage({ type: 'RUN_DURATION_ANALYSIS', payload: { filteredData } })
    }

    const runAnomalyDetection = () => {
        if (!filteredData?.length) return
        setIsAnalyzingAnomalies(true)
        workerRef.current.postMessage({ type: 'RUN_ANOMALY_DETECTION', payload: { filteredData } })
    }

    const runMonteCarlo = () => {
        if (!filteredData?.length) return
        setIsMonteCarloRunning(true)
        workerRef.current.postMessage({ type: 'MONTE_CARLO', payload: { trades: filteredData, numSims: 50 } })
    }

    const resetSimulation = () => {
        setSimulatedSL(0)
        setSimulatedTP(0)
        setSimulatedBE(0)
        setIsSimulating(false)
    }

    const { stats, histograms, scatterData, simulation, diagnostics, equityCurve, heatmap } = analysisResults

    // Send to worker
    useEffect(() => {
        if (filteredData.length === 0) return
        setIsCalculating(true)
        workerRef.current.postMessage({
            type: 'MAE_MFE_ANALYSIS',
            payload: { filteredData, isSimulating, simulatedSL: debouncedSL, simulatedTP: debouncedTP, simulatedBE: debouncedBE }
        })
    }, [filteredData, isSimulating, debouncedSL, debouncedTP, debouncedBE])

    if (filteredData.length === 0) {
        const fileInput = (
            <input
                type="file"
                accept=".csv"
                ref={fileInputRef}
                onChange={handleFileUpload}
                style={{ display: 'none' }}
            />
        )
        return (
            <Box p={8}>
                <VStack spacing={8} maxW="600px" mx="auto" py={20}>
                    <Box textAlign="center">
                        <Heading size="lg" color="white" mb={2}>MAE / MFE Analysis</Heading>
                        <Text color="gray.400">Upload a CSV file with MAE and MFE data to begin analysis</Text>
                    </Box>
                    <EmptyState
                        icon={<Icon as={FaUpload} boxSize={12} color="gray.500" />}
                        title="No Data Available"
                        description="Upload a CSV file from MetaTrader with MAE ($) and MFE ($) columns to start analyzing your trading performance."
                        button={{ text: 'Upload CSV', icon: <Icon as={FaUpload} /> }}
                        onClick={() => fileInputRef.current?.click()}
                    />
                    {fileInput}
                </VStack>
            </Box>
        )
    }

    const efficiency = stats?.avgMfeWinners ? ((stats.avgMfeWinners / (stats.avgMfeWinners + stats.avgMaeWinners)) * 100).toFixed(1) : 0

    return (
        <Box p={6}>
            <PageHeader
                title="MAE / MFE Analysis"
                actions={
                    <Flex align="center" gap={4} wrap="wrap">
                        <input
                            type="file"
                            accept=".csv"
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            style={{ display: 'none' }}
                        />
                        {symbols.length > 1 && (
                            <NativeSelect.Root>
                                <NativeSelect.Field
                                    value={filterSymbol}
                                    onChange={(e) => setFilterSymbol(e.target.value)}
                                    size="sm"
                                    width="auto"
                                    bg="blackAlpha.500"
                                    borderColor="gray.600"
                                    _hover={{ borderColor: 'purple.500' }}
                                >
                                    {symbols.map(s => <option key={s} value={s}>{s === 'All' ? 'All Symbols' : s}</option>)}
                                </NativeSelect.Field>
                                <NativeSelect.Indicator />
                            </NativeSelect.Root>
                        )}
                        {['Buy', 'Sell'].some(t => data.some(d => d.type === t)) && (
                            <NativeSelect.Root>
                                <NativeSelect.Field
                                    value={filterType}
                                    onChange={(e) => setFilterType(e.target.value)}
                                    size="sm"
                                    width="auto"
                                    bg="blackAlpha.500"
                                    borderColor="gray.600"
                                    _hover={{ borderColor: 'purple.500' }}
                                >
                                    <option value="All">All Types</option>
                                    {data.some(d => d.type === 'Buy') && <option value="Buy">Buy</option>}
                                    {data.some(d => d.type === 'Sell') && <option value="Sell">Sell</option>}
                                </NativeSelect.Field>
                                <NativeSelect.Indicator />
                            </NativeSelect.Root>
                        )}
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
                }
            />

            <VStack spacing={16} align="stretch" pb={32}>

                {/* ===== SECTION 1: KPI DASHBOARD ===== */}
                <Box>
                    <SectionHeader
                        icon={<Icon as={FaChartLine} color="purple.400" />}
                        title="Performance Summary"
                        description="Key metrics at a glance"
                    />
                    <SimpleGrid columns={{ base: 2, md: 4, lg: 6 }} gap={4}>
                        <KPICard
                            label="Total Trades"
                            value={stats?.count || 0}
                            subValue={`Win Rate: ${(stats?.winRate || 0).toFixed(1)}%`}
                            color="white"
                        />
                        <KPICard
                            label="Avg MAE (Winners)"
                            value={formatCurrency(stats?.avgMaeWinners || 0)}
                            subValue={`vs Losers: ${formatCurrency(stats?.avgMaeLosers || 0)}`}
                            color="red.300"
                        />
                        <KPICard
                            label="Avg MFE (Winners)"
                            value={formatCurrency(stats?.avgMfeWinners || 0)}
                            subValue={`Avg General: ${formatCurrency(stats?.avgMfe || 0)}`}
                            color="green.300"
                        />
                        <KPICard
                            label="Exit Efficiency"
                            value={`${efficiency}%`}
                            subValue="MFE / (MFE + MAE)"
                            color="blue.300"
                        />
                        <KPICard
                            label="Capture Ratio"
                            value={`${(stats?.captureRatio || 0).toFixed(1)}%`}
                            subValue="Net Profit / Sum MFE"
                            color={stats?.captureRatio > 0 ? 'green.300' : 'red.300'}
                        />
                        <KPICard
                            label="SQN"
                            value={(stats?.sqn || 0).toFixed(2)}
                            subValue="System Quality Number"
                            color={stats?.sqn > 2.5 ? 'green.300' : stats?.sqn > 1.6 ? 'yellow.300' : 'red.300'}
                        />
                    </SimpleGrid>
                </Box>

                {/* ===== SECTION 2: MAIN SCATTER CHARTS ===== */}
                <Box>
                    <SectionHeader
                        icon={<Icon as={FaChartLine} color="blue.400" />}
                        title="Risk vs Reward Analysis"
                        description="Core MAE/MFE visualization"
                    />
                    <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
                        <Card title="MAE vs MFE (Winners vs Losers)">
                            <Box h="400px">
                                <EChartsMaeMfeScatter data={filteredData} />
                            </Box>
                            <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
                                Winners (green) vs Losers (red). Optimal trades are top-right (high MFE, low MAE).
                            </Text>
                        </Card>
                        <Card title="Exit Efficiency (Profit vs MFE)">
                            <Box h="400px">
                                <EChartsEfficiencyScatter data={scatterData?.profitable || []} maxMfe={stats?.maxMfe || 100} />
                            </Box>
                            <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
                                Points near the diagonal line indicate high efficiency (captured most of the move).
                            </Text>
                        </Card>
                    </SimpleGrid>
                </Box>

                {/* ===== SECTION 3: SIMULATION LAB ===== */}
                <Box>
                    <SectionHeader
                        icon={<Icon as={FaFlask} color="purple.400" />}
                        title="Trade Management Simulator"
                        description="Test SL/TP combinations and see projected results"
                    />
                    <Card title="SL/TP Optimization Simulator">
                        <VStack spacing={6} align="stretch">
                            {/* Sliders */}
                            <SimpleGrid columns={{ base: 1, md: 3 }} gap={6}>
                                <Box>
                                    <HStack justify="space-between" mb={2}>
                                        <Text fontSize="sm" color="gray.400">Stop Loss (MAE Limit)</Text>
                                        <Badge colorScheme="red">{simulatedSL.toFixed(1)}</Badge>
                                    </HStack>
                                    <input
                                        type="range"
                                        min="0"
                                        max={Math.ceil(stats?.maxMae || 100)}
                                        step="0.1"
                                        value={simulatedSL}
                                        onChange={(e) => { setSimulatedSL(parseFloat(e.target.value)); setIsSimulating(true) }}
                                        style={{ width: '100%', accentColor: '#ef4444' }}
                                    />
                                </Box>
                                <Box>
                                    <HStack justify="space-between" mb={2}>
                                        <Text fontSize="sm" color="gray.400">Take Profit (MFE Target)</Text>
                                        <Badge colorScheme="green">{simulatedTP.toFixed(1)}</Badge>
                                    </HStack>
                                    <input
                                        type="range"
                                        min="0"
                                        max={Math.ceil(stats?.maxMfe || 100)}
                                        step="0.1"
                                        value={simulatedTP}
                                        onChange={(e) => { setSimulatedTP(parseFloat(e.target.value)); setIsSimulating(true) }}
                                        style={{ width: '100%', accentColor: '#22c55e' }}
                                    />
                                </Box>
                                <Box>
                                    <HStack justify="space-between" mb={2}>
                                        <Text fontSize="sm" color="gray.400">Break Even Trigger</Text>
                                        <Badge colorScheme="blue">{simulatedBE.toFixed(1)}</Badge>
                                    </HStack>
                                    <input
                                        type="range"
                                        min="0"
                                        max={Math.ceil(stats?.maxMfe || 100)}
                                        step="0.1"
                                        value={simulatedBE}
                                        onChange={(e) => { setSimulatedBE(parseFloat(e.target.value)); setIsSimulating(true) }}
                                        style={{ width: '100%', accentColor: '#3b82f6' }}
                                    />
                                </Box>
                            </SimpleGrid>

                            {/* Reset Button */}
                            <Button size="sm" colorScheme="gray" variant="outline" onClick={resetSimulation} alignSelf="flex-start">
                                Reset Simulation
                            </Button>

                            {/* Results */}
                            {simulation && (
                                <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} p={4} bg="blackAlpha.300" borderRadius="xl">
                                    <Box textAlign="center" p={3}>
                                        <Text fontSize="xs" color="gray.400">Profit (Simulated)</Text>
                                        <Text fontSize="xl" fontWeight="bold" color={simulation.totalProfit >= stats.totalProfit ? 'green.300' : 'red.300'}>
                                            {formatCurrency(simulation.totalProfit)}
                                        </Text>
                                        <Text fontSize="xs" color="gray.500">was {formatCurrency(stats.totalProfit)}</Text>
                                    </Box>
                                    <Box textAlign="center" p={3}>
                                        <Text fontSize="xs" color="gray.400">Win Rate (Simulated)</Text>
                                        <Text fontSize="xl" fontWeight="bold">{simulation.winRate.toFixed(1)}%</Text>
                                        <Text fontSize="xs" color="gray.500">was {stats.winRate.toFixed(1)}%</Text>
                                    </Box>
                                    <Box textAlign="center" p={3}>
                                        <Text fontSize="xs" color="gray.400">Trades Affected</Text>
                                        <Text fontSize="xl" fontWeight="bold">{simulation.count}</Text>
                                        <Text fontSize="xs" color="gray.500">W: {simulation.wins} / L: {simulation.losses}</Text>
                                    </Box>
                                </SimpleGrid>
                            )}
                        </VStack>
                    </Card>
                </Box>

                {/* ===== SECTION 4: OPTIMIZATION ===== */}
                <Box>
                    <SectionHeader
                        icon={<Icon as={FaFlask} color="cyan.400" />}
                        title="Optimization Analysis"
                        description="Find optimal SL/TP configurations"
                    />
                    <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
                        <Card title="SL Optimization Curve">
                            {analysisResults.advanced?.optimizationCurve?.length > 0 ? (
                                <Box h="300px">
                                    <EChartsOptimizationArea data={analysisResults.advanced.optimizationCurve} />
                                </Box>
                            ) : (
                                <EmptyState
                                    icon={<Icon as={FaFlask} boxSize={8} color="gray.500" />}
                                    title="No Data"
                                    description="Run analysis to see optimization curve"
                                />
                            )}
                        </Card>
                        <Card title="MFE Probability (Survival Curve)">
                            {analysisResults.advanced?.mfeProbability?.length > 0 ? (
                                <Box h="300px">
                                    <EChartsProbabilityChart data={analysisResults.advanced.mfeProbability} />
                                </Box>
                            ) : (
                                <EmptyState
                                    icon={<Icon as={FaChartLine} boxSize={8} color="gray.500" />}
                                    title="No Data"
                                    description="Run analysis to see probability curve"
                                />
                            )}
                        </Card>
                    </SimpleGrid>

                    {/* Optimization Matrix */}
                    <Card title="2D Optimization Matrix (Grid Search)" mt={6}>
                        {optimizationMatrix ? (
                            <Box>
                                <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} mb={4}>
                                    <Box p={3} bg="blackAlpha.300" borderRadius="lg" borderLeft="4px solid" borderColor="purple.500">
                                        <Text fontSize="xs" color="gray.400">Best Configuration</Text>
                                        <Text fontWeight="bold" color="white">SL: {optimizationMatrix.bestSL} | TP: {optimizationMatrix.bestTP}</Text>
                                    </Box>
                                    <Box p={3} bg="blackAlpha.300" borderRadius="lg" borderLeft="4px solid" borderColor="green.500">
                                        <Text fontSize="xs" color="gray.400">Potential Profit</Text>
                                        <Text fontWeight="bold" color="green.300">{formatCurrency(optimizationMatrix.maxProfit)}</Text>
                                    </Box>
                                    <Box p={3} bg="blackAlpha.300" borderRadius="lg">
                                        <Text fontSize="xs" color="gray.500" fontStyle="italic">
                                            Based on historical simulation. Does not guarantee future results.
                                        </Text>
                                    </Box>
                                </SimpleGrid>
                                <Box h="400px">
                                    <EChartsOptimizationMatrix data={optimizationMatrix} height="400px" />
                                </Box>
                            </Box>
                        ) : (
                            <EmptyState
                                icon={<Icon as={FaFlask} boxSize={10} color="purple.500" />}
                                title="Grid Search Optimization"
                                description="Run exhaustive search simulating thousands of SL/TP combinations to find the most profitable zone."
                                button={{ text: 'Run Grid Search', icon: <Icon as={FaFlask} /> }}
                                onClick={runOptimization}
                            />
                        )}
                    </Card>
                </Box>

                {/* ===== SECTION 5: DISTRIBUTIONS ===== */}
                <Box>
                    <SectionHeader
                        icon={<Icon as={FaChartLine} color="orange.400" />}
                        title="Distribution Analysis"
                        description="Understand your MAE/MFE patterns"
                    />
                    <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
                        <Card title="MAE Distribution (Stop Loss Impact)">
                            <Box h="300px">
                                <EChartsBarChart data={histograms?.mae || []} color="#ef4444" />
                            </Box>
                        </Card>
                        <Card title="MFE Distribution (Take Profit Potential)">
                            <Box h="300px">
                                <EChartsBarChart data={histograms?.mfe || []} color="#22c55e" />
                            </Box>
                        </Card>
                    </SimpleGrid>
                </Box>

                {/* ===== SECTION 6: DIAGNOSTICS ===== */}
                <Box>
                    <SectionHeader
                        icon={<Icon as={FaStethoscope} color="red.400" />}
                        title="Quality Diagnostics"
                        description="Identify issues and improvement opportunities"
                    />
                    <SimpleGrid columns={{ base: 1, lg: 3 }} gap={6}>
                        <Card title="Exit Efficiency Score">
                            <Box h="250px">
                                <EChartsBarChart data={histograms?.efficiency || []} layout="vertical" height="250px" />
                            </Box>
                        </Card>
                        <Card title="Top 5: Missed Opportunities">
                            <Text fontSize="xs" color="gray.500" mb={3}>
                                Trades that lost but had high MFE (TP was missed)
                            </Text>
                            <Table.Root size="sm" variant="simple">
                                <Table.Header>
                                    <Table.Row>
                                        <Table.ColumnHeader color="gray.400">Ticket</Table.ColumnHeader>
                                        <Table.ColumnHeader color="gray.400" isNumeric>MFE</Table.ColumnHeader>
                                        <Table.ColumnHeader color="gray.400" isNumeric>Profit</Table.ColumnHeader>
                                    </Table.Row>
                                </Table.Header>
                                <Table.Body>
                                    {diagnostics?.missedOpps?.slice(0, 5).map(t => (
                                        <Table.Row key={t.ticket}>
                                            <Table.Cell color="white">#{t.ticket}</Table.Cell>
                                            <Table.Cell color="green.300" isNumeric>{formatCurrency(t.mfe)}</Table.Cell>
                                            <Table.Cell color="red.400" isNumeric>{formatCurrency(t.profit)}</Table.Cell>
                                        </Table.Row>
                                    ))}
                                    {(!diagnostics?.missedOpps || diagnostics.missedOpps.length === 0) && (
                                        <Table.Row><Table.Cell colSpan={3} textAlign="center" color="gray.500">No data</Table.Cell></Table.Row>
                                    )}
                                </Table.Body>
                            </Table.Root>
                        </Card>
                        <Card title="Top 5: Dangerous Winners">
                            <Text fontSize="xs" color="gray.500" mb={3}>
                                Winners with high MAE (risky entries)
                            </Text>
                            <Table.Root size="sm" variant="simple">
                                <Table.Header>
                                    <Table.Row>
                                        <Table.ColumnHeader color="gray.400">Ticket</Table.ColumnHeader>
                                        <Table.ColumnHeader color="gray.400" isNumeric>MAE</Table.ColumnHeader>
                                        <Table.ColumnHeader color="gray.400" isNumeric>Profit</Table.ColumnHeader>
                                    </Table.Row>
                                </Table.Header>
                                <Table.Body>
                                    {diagnostics?.dangerousWinners?.slice(0, 5).map(t => (
                                        <Table.Row key={t.ticket}>
                                            <Table.Cell color="white">#{t.ticket}</Table.Cell>
                                            <Table.Cell color="red.300" isNumeric>-{formatCurrency(t.mae)}</Table.Cell>
                                            <Table.Cell color="green.400" isNumeric>{formatCurrency(t.profit)}</Table.Cell>
                                        </Table.Row>
                                    ))}
                                    {(!diagnostics?.dangerousWinners || diagnostics.dangerousWinners.length === 0) && (
                                        <Table.Row><Table.Cell colSpan={3} textAlign="center" color="gray.500">No data</Table.Cell></Table.Row>
                                    )}
                                </Table.Body>
                            </Table.Root>
                        </Card>
                    </SimpleGrid>
                </Box>

                {/* ===== SECTION 7: ADVANCED ML ===== */}
                <Box>
                    <SectionHeader
                        icon={<Icon as={FaFlask} color="blue.400" />}
                        title="Advanced Analysis (ML)"
                        description="Machine learning powered insights"
                    />
                    <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
                        <Card title="Clustering (K-Means)">
                            {clusterData ? (
                                <Box h="400px">
                                    <EChartsClusterScatter data={clusterData} height="400px" />
                                </Box>
                            ) : (
                                <EmptyState
                                    icon={<Icon as={FaFlask} boxSize={8} color="blue.500" />}
                                    title="Behavior Clustering"
                                    description="Automatically group trades into 4 categories based on MAE/MFE patterns"
                                    button={{ text: 'Run Clustering', icon: <Icon as={FaFlask} /> }}
                                    onClick={runClustering}
                                />
                            )}
                        </Card>
                        <Card title="Anomaly Detection">
                            {anomalyData ? (
                                <Box>
                                    <SimpleGrid columns={2} gap={4} mb={4}>
                                        <Box p={3} bg="blackAlpha.300" borderRadius="lg" borderLeft="4px solid" borderColor="red.500">
                                            <Text fontSize="xs" color="gray.400">Anomalies Found</Text>
                                            <Text fontSize="xl" fontWeight="bold" color="red.300">{anomalyData.stats.count}</Text>
                                        </Box>
                                        <Box p={3} bg="blackAlpha.300" borderRadius="lg" borderLeft="4px solid" borderColor="blue.500">
                                            <Text fontSize="xs" color="gray.400">Threshold</Text>
                                            <Text fontSize="xl" fontWeight="bold" color="blue.300">{anomalyData.threshold.toFixed(4)}</Text>
                                        </Box>
                                    </SimpleGrid>
                                    <Box h="300px">
                                        <EChartsOutlierAnalysis data={anomalyData} height="300px" />
                                    </Box>
                                </Box>
                            ) : (
                                <EmptyState
                                    icon={<Icon as={FaExclamationTriangle} boxSize={8} color="red.500" />}
                                    title="Outlier Detection"
                                    description="Find trades with statistically unusual behavior"
                                    button={{ text: 'Detect Anomalies', icon: <Icon as={FaExclamationTriangle} /> }}
                                    onClick={runAnomalyDetection}
                                />
                            )}
                        </Card>
                    </SimpleGrid>
                </Box>

                {/* ===== SECTION 8: MONTE CARLO ===== */}
                <Box>
                    <SectionHeader
                        icon={<Icon as={FaDice} color="purple.400" />}
                        title="Monte Carlo Simulation"
                        description="Test robustness through random resampling"
                    />
                    <Card title="Equity Curves (50 Simulations)">
                        {monteCarloData ? (
                            <Box>
                                <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} mb={4}>
                                    <Box p={3} bg="blackAlpha.300" borderRadius="lg" textAlign="center">
                                        <Text fontSize="xs" color="gray.400">Worst DD (95%)</Text>
                                        <Text fontSize="lg" fontWeight="bold" color="red.300">-{formatCurrency(monteCarloData.stats.p95Dd)}</Text>
                                    </Box>
                                    <Box p={3} bg="blackAlpha.300" borderRadius="lg" textAlign="center">
                                        <Text fontSize="xs" color="gray.400">Median DD</Text>
                                        <Text fontSize="lg" fontWeight="bold" color="yellow.300">-{formatCurrency(monteCarloData.stats.medianDd)}</Text>
                                    </Box>
                                    <Box p={3} bg="blackAlpha.300" borderRadius="lg" textAlign="center">
                                        <Text fontSize="xs" color="gray.400">Median Profit</Text>
                                        <Text fontSize="lg" fontWeight="bold" color="green.300">{formatCurrency(monteCarloData.stats.medianProfit)}</Text>
                                    </Box>
                                </SimpleGrid>
                                <Box h="400px">
                                    <EChartsMonteCarloLines data={monteCarloData.chartData} height="400px" />
                                </Box>
                            </Box>
                        ) : (
                            <EmptyState
                                icon={<Icon as={FaDice} boxSize={10} color="purple.500" />}
                                title="Monte Carlo Simulation"
                                description="Shuffle your trades randomly to see how much of your performance is luck vs skill"
                                button={{ text: 'Run Simulation', icon: <Icon as={FaDice} /> }}
                                onClick={runMonteCarlo}
                            />
                        )}
                    </Card>
                </Box>

                {/* ===== SECTION 9: TIME ANALYSIS ===== */}
                <Box>
                    <SectionHeader
                        icon={<Icon as={FaClock} color="orange.400" />}
                        title="Time Analysis"
                        description="Duration and temporal patterns"
                    />
                    <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
                        <Card title="Duration Analysis">
                            {durationData ? (
                                <Box>
                                    <SimpleGrid columns={2} gap={4} mb={4}>
                                        <Box p={3} bg="blackAlpha.300" borderRadius="lg">
                                            <Text fontSize="xs" color="gray.400">Duration vs MAE Correlation</Text>
                                            <Text fontWeight="bold" color={Math.abs(durationData.correlations?.durationVsMae) > 0.5 ? 'orange.400' : 'white'}>
                                                {(durationData.correlations?.durationVsMae || 0).toFixed(2)}
                                            </Text>
                                        </Box>
                                        <Box p={3} bg="blackAlpha.300" borderRadius="lg">
                                            <Text fontSize="xs" color="gray.400">Duration vs Profit Correlation</Text>
                                            <Text fontWeight="bold" color={Math.abs(durationData.correlations?.durationVsProfit) > 0.5 ? 'blue.400' : 'white'}>
                                                {(durationData.correlations?.durationVsProfit || 0).toFixed(2)}
                                            </Text>
                                        </Box>
                                    </SimpleGrid>
                                    <Box h="300px">
                                        <EChartsDurationAnalysis data={durationData} height="300px" />
                                    </Box>
                                </Box>
                            ) : (
                                <EmptyState
                                    icon={<Icon as={FaClock} boxSize={8} color="orange.500" />}
                                    title="Duration Analysis"
                                    description="Analyze correlation between trade duration and results"
                                    button={{ text: 'Analyze', icon: <Icon as={FaClock} /> }}
                                    onClick={runDurationAnalysis}
                                />
                            )}
                        </Card>
                        <Card title="Trade Frequency Distribution">
                            <Box h="300px">
                                <EChartsTimeDistribution trades={filteredData} />
                            </Box>
                        </Card>
                    </SimpleGrid>
                </Box>

            </VStack>
        </Box>
    )
}
