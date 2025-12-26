import React, { useMemo, useState } from 'react'
import {
  Box, Flex, Heading, Text, Table, Badge, Button,
  HStack, VStack, Checkbox, IconButton,
  Tabs, SimpleGrid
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
  const maxLevel = [ddLevel, wrLevel, pfLevel].sort((a,b)=>levelScore(b)-levelScore(a))[0]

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
  
  // Normalizamos por el peso total y aplicamos penalización de DD
  // Multiplicamos por factor para mantener escala similar a anterior
  return (weightedSum / totalW) * 33 * ddPenalty
}

export default function Selection() {
  const { trades, filters, selectedStrategies, setSelectedStrategies } = useStore()
  const [thresholds, setThresholds] = useState(getAlertThresholds())
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS)
  const [showConfig, setShowConfig] = useState(false)
  const [showSegmentation, setShowSegmentation] = useState(false)

  const allStrategiesTrades = useMemo(() => selectFilteredTrades(trades, filters, []), [trades, filters])
  const selectedTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  const stats = useMemo(() => computeStats(allStrategiesTrades), [allStrategiesTrades])
  
  // Calcular scores y niveles para cada estrategia
  const strategyAnalysis = useMemo(() => {
    return stats.map(s => {
       const strTrades = allStrategiesTrades.filter(t => t.strategy === s.strategy)
       const score = computeScore(s, strTrades, thresholds, weights)
       
       const pfLevel = assessProfitFactor(s.profitFactor, thresholds)
       const wrLevel = assessWinRate(s.winRate, thresholds)
       const ddLevel = assessDrawdown(s.maxDdAbs, strTrades, thresholds)
       
       return {
         ...s,
         score,
         pfLevel,
         wrLevel,
         ddLevel
       }
    }).sort((a,b) => b.score - a.score)
  }, [stats, allStrategiesTrades, thresholds, weights])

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
        <Flex justify="space-between" align="center">
            <Heading size="lg" color="white">Selección de Estrategias</Heading>
            <HStack>
                <Button size="sm" onClick={() => setShowSegmentation(!showSegmentation)}>
                    {showSegmentation ? 'Ocultar Análisis Avanzado' : 'Mostrar Análisis Avanzado'}
                </Button>
                <Button size="sm" onClick={() => setShowConfig(!showConfig)}>
                    {showConfig ? 'Ocultar Configuración' : 'Configurar Alertas y Pesos'}
                </Button>
            </HStack>
        </Flex>
        <FilterBar />
      </Flex>

      {showConfig && (
        <SimpleGrid columns={{base: 1, lg: 2}} spacing={6} mb={8}>
            <Card title="Umbrales de Alerta">
                <ThresholdEditor thresholds={thresholds} onChange={setThresholds} />
            </Card>
            <Card title="Pesos del Score">
                <WeightEditor weights={weights} onChange={setWeights} />
            </Card>
        </SimpleGrid>
      )}
      
      {showSegmentation && (
        <VStack spacing={8} mb={8} align="stretch">
            <RegimeSegmentation trades={selectedTrades} />
            
            <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
                <Card title="Correlación entre Estrategias (Seleccionadas)">
                     <EChartsCorrelationMatrix trades={selectedTrades} selectedStrategies={selectedStrategies} />
                </Card>
                <Card title="Mapa de Calor (Retornos Diarios)">
                     <EChartsCalendarHeatmap trades={selectedTrades} />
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

            <LiveOpsSimulator trades={selectedTrades} />
            
            <MonteCarloAnalysis trades={selectedTrades} />
        </VStack>
      )}

      <Card title="Ranking de Estrategias (Score Compuesto)">
        <Table.Root size="sm" variant="simple">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader color="gray.400">Sel</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400">Estrategia</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Score</Table.ColumnHeader>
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
                <Table.Cell isNumeric fontWeight="bold" color="blue.300">
                    {s.score.toFixed(1)}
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
    </Box>
  )
}
