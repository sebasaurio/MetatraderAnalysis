import React, { useState, useRef, useEffect } from 'react'
import Papa from 'papaparse'
import { 
    Box, 
    Button, 
    Flex, 
    Heading, 
    Icon, 
    SimpleGrid, 
    Text, 
    Table,
    Badge,
    VStack,
    HStack
} from '@chakra-ui/react'
import { FaUpload, FaBalanceScale, FaCheckCircle, FaTimesCircle, FaTrophy, FaEquals } from 'react-icons/fa'
import Card from './ui/Card'
import TooltipIcon from './ui/TooltipIcon'
import { formatCurrency } from '../shared/config/format'

export default function ComparisonMode({ workerRef }) {
    const [fileA, setFileA] = useState(null)
    const [dataA, setDataA] = useState([])
    const [fileB, setFileB] = useState(null)
    const [dataB, setDataB] = useState([])
    
    const [comparisonResult, setComparisonResult] = useState(null)
    const [isComparing, setIsComparing] = useState(false)
    const [error, setError] = useState(null)

    const fileInputARef = useRef(null)
    const fileInputBRef = useRef(null)

    useEffect(() => {
        const handleCustomMessage = (e) => {
            const data = e.detail
            if (data.type === 'COMPARISON_ANALYSIS_RESULT') {
                if (data.success) {
                    setComparisonResult(data.result)
                } else {
                    setError(data.error)
                }
                setIsComparing(false)
            }
        }

        window.addEventListener('comparison-result', handleCustomMessage)
        
        return () => {
            window.removeEventListener('comparison-result', handleCustomMessage)
        }
    }, [])

    const parseFile = (file, callback) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            delimiter: ';',
            complete: (results) => {
                const processed = results.data.map(row => {
                    const mae = parseFloat(row['MAE ($)'])
                    const mfe = parseFloat(row['MFE ($)'])
                    const profit = parseFloat(row['Profit/Loss'])
                    
                    if (isNaN(mae) || isNaN(mfe) || isNaN(profit)) return null
                    
                    return {
                        mae: Math.abs(mae),
                        mfe: Math.abs(mfe),
                        profit: profit
                    }
                }).filter(Boolean)
                callback(processed)
            }
        })
    }

    const handleUploadA = (e) => {
        const file = e.target.files[0]
        if (!file) return
        setFileA(file)
        parseFile(file, setDataA)
    }

    const handleUploadB = (e) => {
        const file = e.target.files[0]
        if (!file) return
        setFileB(file)
        parseFile(file, setDataB)
    }

    const runAnalysis = () => {
        if (dataA.length === 0 || dataB.length === 0) return
        setIsComparing(true)
        setError(null)
        
        if (window.runComparison) {
            window.runComparison(dataA, dataB)
        } else {
            setError("Error: Worker connection not available")
            setIsComparing(false)
        }
    }

    // Helper to render significance badge
    const renderSignificance = (testResult, betterVal, isHigherBetter = true) => {
        if (!testResult) return null
        
        const { significant, diff, tScore, zScore } = testResult
        const score = tScore || zScore || 0
        
        // If not significant
        if (!significant) return <Badge colorScheme="gray">Empate Técnico</Badge>

        // If significant
        const isPositiveDiff = diff > 0 // A - B > 0 means A is higher
        
        let winner = ''
        if (isHigherBetter) {
            winner = isPositiveDiff ? 'A' : 'B'
        } else {
            // For MAE (lower is better), if A is higher (positive diff), B wins
            winner = isPositiveDiff ? 'B' : 'A'
        }

        return (
            <Badge colorScheme={winner === 'A' ? 'blue' : 'purple'} variant="solid">
                Gana Estrategia {winner}
            </Badge>
        )
    }

    return (
        <Flex direction="column" gap={6}>
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
                {/* Strategy A Input */}
                <Card 
                    title="Estrategia A (Base)" 
                    right={fileA && <Badge colorScheme="blue">{dataA.length} Trades</Badge>}
                    borderColor="blue.500"
                >
                    <Flex direction="column" align="center" justify="center" p={6} border="1px dashed" borderColor="gray.600" borderRadius="md">
                        <input 
                            type="file" 
                            accept=".csv"
                            ref={fileInputARef}
                            onChange={handleUploadA}
                            style={{ display: 'none' }}
                        />
                        {fileA ? (
                            <VStack>
                                <Icon as={FaCheckCircle} color="blue.400" boxSize={8} />
                                <Text fontWeight="bold">{fileA.name}</Text>
                                <Button size="xs" onClick={() => fileInputARef.current?.click()}>Cambiar Archivo</Button>
                            </VStack>
                        ) : (
                            <VStack>
                                <Icon as={FaUpload} color="gray.500" boxSize={8} />
                                <Button colorScheme="blue" onClick={() => fileInputARef.current?.click()}>Cargar CSV A</Button>
                            </VStack>
                        )}
                    </Flex>
                </Card>

                {/* Strategy B Input */}
                <Card 
                    title="Estrategia B (Challenger)" 
                    right={fileB && <Badge colorScheme="purple">{dataB.length} Trades</Badge>}
                    borderColor="purple.500"
                >
                    <Flex direction="column" align="center" justify="center" p={6} border="1px dashed" borderColor="gray.600" borderRadius="md">
                        <input 
                            type="file" 
                            accept=".csv"
                            ref={fileInputBRef}
                            onChange={handleUploadB}
                            style={{ display: 'none' }}
                        />
                        {fileB ? (
                            <VStack>
                                <Icon as={FaCheckCircle} color="purple.400" boxSize={8} />
                                <Text fontWeight="bold">{fileB.name}</Text>
                                <Button size="xs" onClick={() => fileInputBRef.current?.click()}>Cambiar Archivo</Button>
                            </VStack>
                        ) : (
                            <VStack>
                                <Icon as={FaUpload} color="gray.500" boxSize={8} />
                                <Button colorScheme="purple" onClick={() => fileInputBRef.current?.click()}>Cargar CSV B</Button>
                            </VStack>
                        )}
                    </Flex>
                </Card>
            </SimpleGrid>

            {/* Action Button */}
            <Flex justify="center">
                <Button 
                    size="lg" 
                    colorScheme="green" 
                    leftIcon={<Icon as={FaBalanceScale} />}
                    isDisabled={dataA.length === 0 || dataB.length === 0 || isComparing}
                    isLoading={isComparing}
                    onClick={() => {
                        if (dataA.length && dataB.length) {
                            if (window.runComparison) window.runComparison(dataA, dataB)
                        }
                    }}
                >
                    Ejecutar Comparativa (A/B Test)
                </Button>
            </Flex>

            {/* Results */}
            {comparisonResult && (
                <Flex direction="column" gap={6} animation="fadeIn 0.5s">
                    <Heading size="md" color="white" textAlign="center">Resultados del A/B Testing</Heading>
                    
                    <Card>
                        <Table.Root size="md" variant="simple">
                            <Table.Header>
                                <Table.Row>
                                    <Table.ColumnHeader color="gray.400">Métrica</Table.ColumnHeader>
                                    <Table.ColumnHeader color="blue.300" isNumeric>Estrategia A</Table.ColumnHeader>
                                    <Table.ColumnHeader color="purple.300" isNumeric>Estrategia B</Table.ColumnHeader>
                                    <Table.ColumnHeader color="gray.400" isNumeric>Diferencia</Table.ColumnHeader>
                                    <Table.ColumnHeader color="white" textAlign="center">Veredicto (Stat. Sig.)</Table.ColumnHeader>
                                </Table.Row>
                            </Table.Header>
                            <Table.Body>
                                {/* Net Profit */}
                                <Table.Row>
                                    <Table.Cell fontWeight="bold">Profit Promedio / Trade</Table.Cell>
                                    <Table.Cell isNumeric>{formatCurrency(comparisonResult.metricsA.avgProfit)}</Table.Cell>
                                    <Table.Cell isNumeric>{formatCurrency(comparisonResult.metricsB.avgProfit)}</Table.Cell>
                                    <Table.Cell isNumeric color={comparisonResult.tests.profit.diff > 0 ? 'green.300' : 'red.300'}>
                                        {formatCurrency(comparisonResult.tests.profit.diff)}
                                    </Table.Cell>
                                    <Table.Cell textAlign="center">
                                        {renderSignificance(comparisonResult.tests.profit, comparisonResult.metricsA.avgProfit, true)}
                                    </Table.Cell>
                                </Table.Row>

                                {/* Win Rate */}
                                <Table.Row>
                                    <Table.Cell fontWeight="bold">Win Rate</Table.Cell>
                                    <Table.Cell isNumeric>{comparisonResult.metricsA.winRate.toFixed(2)}%</Table.Cell>
                                    <Table.Cell isNumeric>{comparisonResult.metricsB.winRate.toFixed(2)}%</Table.Cell>
                                    <Table.Cell isNumeric color={comparisonResult.tests.winRate.diff > 0 ? 'green.300' : 'red.300'}>
                                        {(comparisonResult.tests.winRate.diff * 100).toFixed(2)}%
                                    </Table.Cell>
                                    <Table.Cell textAlign="center">
                                        {renderSignificance(comparisonResult.tests.winRate, comparisonResult.metricsA.winRate, true)}
                                    </Table.Cell>
                                </Table.Row>

                                {/* MAE (Lower is better) */}
                                <Table.Row>
                                    <Table.Cell fontWeight="bold">MAE Promedio (Riesgo)</Table.Cell>
                                    <Table.Cell isNumeric>{formatCurrency(comparisonResult.tests.mae.mean1)}</Table.Cell>
                                    <Table.Cell isNumeric>{formatCurrency(comparisonResult.tests.mae.mean2)}</Table.Cell>
                                    <Table.Cell isNumeric>
                                        {formatCurrency(comparisonResult.tests.mae.diff)}
                                    </Table.Cell>
                                    <Table.Cell textAlign="center">
                                        {renderSignificance(comparisonResult.tests.mae, comparisonResult.tests.mae.mean1, false)}
                                    </Table.Cell>
                                </Table.Row>

                                {/* SQN */}
                                <Table.Row>
                                    <Table.Cell fontWeight="bold">SQN (Calidad)</Table.Cell>
                                    <Table.Cell isNumeric>{comparisonResult.metricsA.sqn.toFixed(2)}</Table.Cell>
                                    <Table.Cell isNumeric>{comparisonResult.metricsB.sqn.toFixed(2)}</Table.Cell>
                                    <Table.Cell isNumeric color={comparisonResult.metricsA.sqn > comparisonResult.metricsB.sqn ? 'blue.300' : 'purple.300'}>
                                        {(comparisonResult.metricsA.sqn - comparisonResult.metricsB.sqn).toFixed(2)}
                                    </Table.Cell>
                                    <Table.Cell textAlign="center">
                                        <Badge colorScheme="gray">Comparativa Directa</Badge>
                                    </Table.Cell>
                                </Table.Row>
                            </Table.Body>
                        </Table.Root>
                    </Card>

                    {/* Summary Verdict */}
                    <Card bg="gray.900" borderColor={comparisonResult.metricsA.totalProfit > comparisonResult.metricsB.totalProfit ? 'blue.500' : 'purple.500'}>
                        <VStack spacing={4} py={4}>
                            <Icon as={FaTrophy} boxSize={12} color="yellow.400" />
                            <Heading size="md" color="white">
                                Ganador Global: Estrategia {comparisonResult.metricsA.totalProfit > comparisonResult.metricsB.totalProfit ? 'A' : 'B'}
                            </Heading>
                            <Text color="gray.400" textAlign="center" maxW="600px">
                                La Estrategia {comparisonResult.metricsA.totalProfit > comparisonResult.metricsB.totalProfit ? 'A' : 'B'} generó un Profit Total mayor 
                                ({formatCurrency(Math.max(comparisonResult.metricsA.totalProfit, comparisonResult.metricsB.totalProfit))}). 
                                {comparisonResult.tests.profit.significant 
                                    ? " La diferencia en el promedio por trade es estadísticamente significativa, lo que sugiere que no es producto del azar." 
                                    : " Sin embargo, la diferencia promedio por trade NO es estadísticamente significativa. Se recomienda obtener más datos para confirmar."}
                            </Text>
                        </VStack>
                    </Card>
                </Flex>
            )}
        </Flex>
    )
}
