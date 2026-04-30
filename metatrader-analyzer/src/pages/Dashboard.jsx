import React, { useMemo, useState, useRef } from 'react'
import { useStore } from '../store/useStore'
import { parseCsvFile, parseCsvText } from '../services/csv'
import Overview from '../components/Overview'
import Card from '../components/ui/Card'
import { formatCurrency } from '../shared/config/format'
import { EChartsEquityCurve } from '../components/charts/EChartsEquityCurve'
import { EChartsBarChart } from '../components/charts/EChartsBarChart'
import { selectFilteredTrades, applyWeights } from '../features/trades/selectors'
import { buildEquitySeries, buildDailyPnl, computeMaxDrawdown } from '../shared/utils/series'
import FilterBar from '../components/FilterBar'
import { Box, Flex, Heading, Text, Button, Input, SimpleGrid, Stat, Icon } from '@chakra-ui/react'
import { toaster } from '../components/ui/toaster'
import { FaUpload } from 'react-icons/fa'
import { FiTrendingUp, FiTrendingDown } from 'react-icons/fi'

const TrendBadge = ({ value, suffix = '%' }) => {
  if (!value || !Number.isFinite(value)) return null
  const isPositive = value >= 0
  return (
    <Box
      display="inline-flex"
      alignItems="center"
      gap={1}
      px={2}
      py={0.5}
      borderRadius="999px"
      bg={isPositive ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)'}
      border="1px solid"
      borderColor={isPositive ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}
      ml={2}
    >
      <Icon as={isPositive ? FiTrendingUp : FiTrendingDown} color={isPositive ? 'green.400' : 'red.400'} boxSize={3} />
      <Text fontSize="xs" fontWeight="700" color={isPositive ? 'green.400' : 'red.400'}>
        {isPositive ? '+' : ''}{value.toFixed(1)}{suffix}
      </Text>
    </Box>
  )
}

const MetricCard = ({ title, label, value, color, trend, trendSuffix, icon: IconEl, chart }) => (
  <Card title={title}>
    <Flex align="center" justify="space-between">
      <Stat.Root>
        <Stat.Label color="gray.400" fontSize="xs">{label}</Stat.Label>
        <Stat.ValueText color={color} fontSize="xl" fontWeight="800">
          {value}
        </Stat.ValueText>
        <TrendBadge value={trend} suffix={trendSuffix} />
      </Stat.Root>
      {IconEl && <Icon as={IconEl} boxSize={6} color={color} opacity={0.6} />}
    </Flex>
    {chart && <Box h="60px" mt={2}>{chart}</Box>}
  </Card>
)

export default function Dashboard() {
  const {
    trades,
    setTrades,
    setHeaders,
    setRawByTicket,
    error,
    setError,
  } = useStore()
  const [fileName, setFileName] = useState('')
  const { filters, selectedStrategies } = useStore()
  const fileInputRef = useRef(null)

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  const equitySeries = useMemo(() => buildEquitySeries(filteredTrades), [filteredTrades])
  const balance = equitySeries.length ? equitySeries[equitySeries.length - 1].equity : 0
  const maxDD = useMemo(() => computeMaxDrawdown(equitySeries), [equitySeries])
  const daily = useMemo(() => buildDailyPnl(filteredTrades), [filteredTrades])
  const bestDay = daily.length ? Math.max(...daily.map(d => d.pnl)) : 0
  const worstDay = daily.length ? Math.min(...daily.map(d => d.pnl)) : 0

  // Trend: compare last 7 days PnL vs previous 7 days
  const weekTrend = useMemo(() => {
    if (daily.length < 2) return null
    const sorted = [...daily].sort((a, b) => a.day.localeCompare(b.day))
    const last7 = sorted.slice(-7)
    const prev7 = sorted.slice(-14, -7)
    if (last7.length === 0 || prev7.length === 0) return null
    const last7Sum = last7.reduce((s, d) => s + d.pnl, 0)
    const prev7Sum = prev7.reduce((s, d) => s + d.pnl, 0)
    if (prev7Sum === 0) return null
    return (last7Sum / Math.abs(prev7Sum)) * 100
  }, [daily])

  const weekPnl = useMemo(() => {
    if (daily.length === 0) return 0
    const sorted = [...daily].sort((a, b) => a.day.localeCompare(b.day))
    return sorted.slice(-7).reduce((s, d) => s + d.pnl, 0)
  }, [daily])

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setError('')
    try {
      const { normalized, fields, rawByTicket, missing } = await parseCsvFile(file)
      if (missing.length) {
        setError(`Faltan columnas requeridas: ${missing.join(', ')}`)
        return
      }
      setHeaders(fields)
      setRawByTicket(rawByTicket)
      setTrades(normalized)
    } catch (err) {
      setError(String(err))
    }
  }

  return (
    <Box p={6}>
      <Flex direction="column" gap={6} mb={10}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
          <Heading size="lg" color="white">Dashboard</Heading>
          <Flex align="center" gap={3}>
             <input 
               type="file" 
               accept=".csv" 
               ref={fileInputRef} 
               onChange={handleFile} 
               style={{ display: 'none' }} 
             />
             <Button 
               leftIcon={<Icon as={FaUpload} />} 
               colorScheme="blue" 
               onClick={() => fileInputRef.current?.click()}
               size="sm"
             >
               Subir CSV
             </Button>
             {fileName && <Text fontSize="sm" color="gray.400">{fileName}</Text>}
          </Flex>
        </Flex>
        
        <FilterBar />
        
        {error && (
          <Box bg="red.900" color="red.200" p={3} borderRadius="md" borderWidth="1px" borderColor="red.700">
            {error}
          </Box>
        )}
      </Flex>

      {filteredTrades && filteredTrades.length > 0 && (
        <Box mb={10}>
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3, xl: 5 }} gap={8}>
            <MetricCard
              title="Balance"
              label="Acumulado"
              value={formatCurrency(balance)}
              color={balance >= 0 ? 'green.400' : 'red.400'}
              trend={weekTrend}
              chart={<EChartsEquityCurve data={equitySeries} isMini={true} height="60px" color="#7c83ff" />}
            />

            <MetricCard
              title="Semana"
              label="PnL 7 días"
              value={formatCurrency(weekPnl)}
              color={weekPnl >= 0 ? 'green.400' : 'red.400'}
              trend={weekTrend}
              chart={<EChartsBarChart data={daily.slice(-14)} dataKey="pnl" categoryKey="day" isMini={true} height="60px" color={weekPnl >= 0 ? '#10b981' : '#ef4444'} />}
            />

            <MetricCard
              title="Max Drawdown"
              label="Peak→Trough"
              value={formatCurrency(-Math.abs(maxDD))}
              color="red.400"
            />

            <MetricCard
              title="Best Day"
              label="Máximo diario"
              value={formatCurrency(bestDay)}
              color="green.400"
            />

            <MetricCard
              title="Worst Day"
              label="Mínimo diario"
              value={formatCurrency(worstDay)}
              color="red.400"
            />
          </SimpleGrid>
        </Box>
      )}

      {filteredTrades && filteredTrades.length > 0 ? (
        <Overview trades={filteredTrades} />
      ) : (
        <Box 
          p={8} 
          bg="gray.800" 
          borderRadius="lg" 
          textAlign="center" 
          borderWidth="1px" 
          borderColor="gray.700"
          borderStyle="dashed"
        >
          <Text color="gray.400" fontSize="lg">
            Sube o carga un CSV para ver el dashboard con métricas, tarjetas y gráficos.
          </Text>
        </Box>
      )}
    </Box>
  )
}
