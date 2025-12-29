import React, { useState, useEffect, useRef } from 'react'
import {
  Dialog,
  Button,
  SimpleGrid,
  Box,
  Text,
  Badge,
  VStack,
  HStack,
  Spinner,
  Flex
} from '@chakra-ui/react'
import { formatCurrency, formatPercent, formatFloat } from '../shared/config/format'

export default function StrategyComparisonModal({ isOpen, onClose, strategyA, strategyB }) {
    const [result, setResult] = useState(null)
    const [loading, setLoading] = useState(false)
    const workerRef = useRef(null)

    useEffect(() => {
        if (!isOpen || !strategyA || !strategyB) return

        setLoading(true)
        setResult(null)
        workerRef.current = new Worker(new URL('../workers/analysis.worker.js', import.meta.url), { type: 'module' })
        
        workerRef.current.onmessage = (e) => {
            if (e.data.type === 'COMPARISON_ANALYSIS_RESULT') {
                setResult(e.data.result)
                setLoading(false)
            }
        }

        // Format data for worker
        const formatData = (trades) => trades.map(t => ({
            profit: t.netProfit || 0,
            mae: Math.abs(parseFloat(t['MAE ($)'] || t.mae || t.MAE || 0)),
            mfe: Math.abs(parseFloat(t['MFE ($)'] || t.mfe || t.MFE || 0))
        }))

        const dataA = formatData(strategyA.trades)
        const dataB = formatData(strategyB.trades)

        workerRef.current.postMessage({
            type: 'RUN_COMPARISON_ANALYSIS',
            payload: { dataA, dataB }
        })

        return () => {
            workerRef.current?.terminate()
        }
    }, [isOpen, strategyA, strategyB])

    const getSignificanceBadge = (pVal) => {
        if (pVal < 0.01) return <Badge colorScheme="green">Muy Signif. (p&lt;0.01)</Badge>
        if (pVal < 0.05) return <Badge colorScheme="blue">Signif. (p&lt;0.05)</Badge>
        return <Badge colorScheme="gray">No Signif.</Badge>
    }

    const renderMetricRow = (label, valA, valB, formatFn = v => v, pVal = null, note = '') => {
        return (
            <Box p={3} borderBottom="1px solid" borderColor="whiteAlpha.100">
                <SimpleGrid columns={3} alignItems="center">
                    <VStack align="start" spacing={0}>
                        <Text fontSize="sm" color="gray.400">{label}</Text>
                        {note && <Text fontSize="xs" color="gray.600">{note}</Text>}
                    </VStack>
                    <Text fontWeight="bold" textAlign="center">{formatFn(valA)}</Text>
                    <Text fontWeight="bold" textAlign="center">{formatFn(valB)}</Text>
                </SimpleGrid>
                {pVal !== null && (
                    <HStack justify="center" mt={1}>
                        <Text fontSize="xs" color="gray.500">Test Estadístico:</Text>
                        {getSignificanceBadge(pVal)}
                    </HStack>
                )}
            </Box>
        )
    }

    if (!strategyA || !strategyB) return null

    return (
        <Dialog.Root open={isOpen} onOpenChange={(e) => !e.open && onClose()} size="xl" scrollBehavior="inside">
            <Dialog.Backdrop backdropFilter="blur(4px)" />
            <Dialog.Positioner>
                <Dialog.Content bg="gray.900" color="white" maxWidth="800px">
                    <Dialog.Header borderBottomWidth="1px" borderColor="whiteAlpha.200" pb={4}>
                         <Flex justify="space-between" align="center">
                            <Dialog.Title fontSize="lg" fontWeight="bold">Comparación Estadística</Dialog.Title>
                            <Dialog.CloseTrigger />
                         </Flex>
                    </Dialog.Header>
                    <Dialog.Body py={6}>
                        {loading && <Flex justify="center" py={10}><Spinner size="xl" /></Flex>}
                        {!loading && result && (
                            <Box>
                                <SimpleGrid columns={3} mb={4} borderBottom="2px solid" borderColor="whiteAlpha.200" pb={2}>
                                    <Text fontWeight="bold" color="gray.400">Métrica</Text>
                                    <Text fontWeight="bold" textAlign="center" color="blue.300">{strategyA.name}</Text>
                                    <Text fontWeight="bold" textAlign="center" color="purple.300">{strategyB.name}</Text>
                                </SimpleGrid>
                                
                                {renderMetricRow('Beneficio Total', result.metricsA.totalProfit, result.metricsB.totalProfit, formatCurrency)}
                                {renderMetricRow('Beneficio Promedio', result.metricsA.avgProfit, result.metricsB.avgProfit, formatCurrency, result.tests.profit.pValue)}
                                {renderMetricRow('Win Rate', result.metricsA.winRate / 100, result.metricsB.winRate / 100, formatPercent, result.tests.winRate.pValue)}
                                {renderMetricRow('SQN (Calidad)', result.metricsA.sqn, result.metricsB.sqn, formatFloat)}
                                
                                {renderMetricRow('MAE Promedio (Riesgo)', result.tests.mae.mean1, result.tests.mae.mean2, formatCurrency, result.tests.mae.pValue, 'Menor es mejor')}
                            </Box>
                        )}
                    </Dialog.Body>
                    <Dialog.Footer>
                        <Dialog.ActionTrigger asChild>
                            <Button variant="outline" onClick={onClose}>Cerrar</Button>
                        </Dialog.ActionTrigger>
                    </Dialog.Footer>
                </Dialog.Content>
            </Dialog.Positioner>
        </Dialog.Root>
    )
}
