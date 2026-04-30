import React, { useMemo } from 'react'
import { Box, Text, SimpleGrid, VStack, HStack, Badge } from '@chakra-ui/react'
import { BaseEChart } from './BaseEChart'
import Card from '../ui/Card'
import { formatCurrency } from '../../shared/config/format'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

// Trading Sessions (UTC)
const SESSIONS = {
  asian: {
    name: 'Asiática',
    nameShort: 'ASIA',
    startHour: 0,
    endHour: 9,
    color: '#8b5cf6', // purple
    cities: 'Tokio, Hong Kong, Singapur'
  },
  london: {
    name: 'Londres',
    nameShort: 'LON',
    startHour: 8,
    endHour: 17,
    color: '#3b82f6', // blue
    cities: 'Londres, Fráncfort'
  },
  newYork: {
    name: 'Nueva York',
    nameShort: 'NY',
    startHour: 13,
    endHour: 22,
    color: '#22c55e', // green
    cities: 'Nueva York'
  },
  sydney: {
    name: 'Sídney',
    nameShort: 'SID',
    startHour: 22,
    endHour: 7,
    color: '#f59e0b', // amber
    cities: 'Sídney'
  }
}

// Get session for a given hour (UTC)
const getSession = (hour) => {
  // Sydney: 22-07
  if (hour >= 22 || hour < 7) return 'sydney'
  // Asian: 00-09 (overlaps with Sydney)
  if (hour >= 0 && hour < 9) return 'asian'
  // London: 08-17
  if (hour >= 8 && hour < 17) return 'london'
  // New York: 13-22
  if (hour >= 13 && hour < 22) return 'newYork'
  return null
}

export default function EChartsTradingSessionAnalysis({ trades }) {
  const analysis = useMemo(() => {
    if (!trades || trades.length === 0) return null

    // Session stats
    const sessionStats = {
      asian: { trades: 0, net: 0, wins: 0, losses: 0, expectancy: 0, avgWin: 0, avgLoss: 0 },
      london: { trades: 0, net: 0, wins: 0, losses: 0, expectancy: 0, avgWin: 0, avgLoss: 0 },
      newYork: { trades: 0, net: 0, wins: 0, losses: 0, expectancy: 0, avgWin: 0, avgLoss: 0 },
      sydney: { trades: 0, net: 0, wins: 0, losses: 0, expectancy: 0, avgWin: 0, avgLoss: 0 }
    }

    // Also track by hour for hourly distribution
    const hourlyData = Array(24).fill(null).map(() => ({
      trades: 0, net: 0, wins: 0, losses: 0
    }))

    trades.forEach(t => {
      const d = t.closeTime || t.openTime
      const date = typeof d === 'string' ? new Date(d) : d
      if (!date || isNaN(date.getTime())) return

      // Use UTC hour
      const hour = date.getUTCHours()
      const session = getSession(hour)
      const net = t.netProfit || 0
      const isWin = net > 0

      if (session) {
        sessionStats[session].trades++
        sessionStats[session].net += net
        if (isWin) sessionStats[session].wins++
        else sessionStats[session].losses++
      }

      hourlyData[hour].trades++
      hourlyData[hour].net += net
      if (isWin) hourlyData[hour].wins++
      else hourlyData[hour].losses++
    })

    // Calculate expectancy and avg win/loss for each session
    Object.keys(sessionStats).forEach(key => {
      const s = sessionStats[key]
      s.expectancy = s.trades > 0 ? s.net / s.trades : 0
      s.winRate = s.trades > 0 ? (s.wins / s.trades) * 100 : 0
      s.avgWin = s.wins > 0 ? (s.net > 0 ? s.net / s.wins : 0) : 0
      const losses = s.trades - s.wins
      s.avgLoss = losses > 0 ? Math.abs(s.net - (s.trades * s.avgWin)) / losses : 0
    })

    // Hourly chart data
    const hourlyChartData = hourlyData.map((h, i) => ({
      hour: i,
      label: `${i.toString().padStart(2, '0')}:00`,
      expectancy: h.trades > 0 ? h.net / h.trades : 0,
      trades: h.trades,
      net: h.net,
      winRate: h.trades > 0 ? (h.wins / h.trades) * 100 : 0
    }))

    // Session comparison chart
    const sessionChartData = Object.entries(sessionStats)
      .filter(([_, s]) => s.trades > 0)
      .map(([key, s]) => ({
        key,
        ...s,
        name: SESSIONS[key].nameShort,
        color: SESSIONS[key].color
      }))
      .sort((a, b) => b.expectancy - a.expectancy)

    const hourlyOption = {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' },
        padding: 12,
        formatter: (params) => {
          const d = hourlyChartData[params[0].dataIndex]
          return `
            <div style="font-weight:bold;margin-bottom:6px">${d.label} UTC</div>
            <div style="display:grid;grid-template-columns:auto auto;gap:3px 20px;font-size:0.85rem">
              <span style="color:#9ca3af">Esperanza:</span>
              <span style="font-weight:bold;color:${d.expectancy >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(d.expectancy)}</span>
              <span style="color:#9ca3af">Trades:</span>
              <span style="font-weight:bold">${d.trades}</span>
              <span style="color:#9ca3af">Net:</span>
              <span style="font-weight:bold;color:${d.net >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(d.net)}</span>
              <span style="color:#9ca3af">Win Rate:</span>
              <span style="font-weight:bold">${d.winRate.toFixed(1)}%</span>
            </div>
          `
        }
      },
      grid: { left: 60, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'category',
        data: hourlyChartData.map(h => h.label),
        axisLabel: {
          color: '#94a3b8',
          fontSize: 9,
          interval: 2
        },
        axisLine: { lineStyle: { color: '#334155' } }
      },
      yAxis: {
        type: 'value',
        name: 'Esperanza ($)',
        nameLocation: 'middle',
        nameGap: 45,
        axisLabel: {
          formatter: (v) => formatCurrency(v, 0),
          color: '#94a3b8',
          fontSize: 10
        },
        splitLine: { lineStyle: { type: 'dashed', opacity: 0.15 } },
        axisLine: { lineStyle: { color: '#334155' } }
      },
      series: [{
        type: 'bar',
        data: hourlyChartData.map(h => ({
          value: h.expectancy,
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: h.expectancy >= 0
                ? [{ offset: 0, color: '#4ade80' }, { offset: 1, color: 'rgba(74,222,128,0.3)' }]
                : [{ offset: 0, color: '#f87171' }, { offset: 1, color: 'rgba(248,113,113,0.3)' }]
            },
            borderRadius: h.expectancy >= 0 ? [4, 4, 0, 0] : [0, 0, 4, 4]
          }
        })),
        barWidth: '80%'
      }]
    }

    // Session bar chart
    const sessionBarOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' },
        padding: 12,
        formatter: (params) => {
          const d = sessionChartData[params[0].dataIndex]
          return `
            <div style="font-weight:bold;margin-bottom:6px">${SESSIONS[d.key].name}</div>
            <div style="display:grid;grid-template-columns:auto auto;gap:3px 20px;font-size:0.85rem">
              <span style="color:#9ca3af">Esperanza:</span>
              <span style="font-weight:bold;color:${d.expectancy >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(d.expectancy)}</span>
              <span style="color:#9ca3af">Trades:</span>
              <span style="font-weight:bold">${d.trades}</span>
              <span style="color:#9ca3af">Win Rate:</span>
              <span style="font-weight:bold">${d.winRate.toFixed(1)}%</span>
              <span style="color:#9ca3af">Net:</span>
              <span style="font-weight:bold;color:${d.net >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(d.net)}</span>
            </div>
          `
        }
      },
      grid: { left: 80, right: 30, top: 10, bottom: 30 },
      xAxis: {
        type: 'category',
        data: sessionChartData.map(s => s.name),
        axisLabel: { color: '#94a3b8', fontSize: 11 },
        axisLine: { lineStyle: { color: '#334155' } }
      },
      yAxis: {
        type: 'value',
        name: 'Esperanza ($)',
        nameLocation: 'middle',
        nameGap: 55,
        axisLabel: {
          formatter: (v) => formatCurrency(v, 0),
          color: '#94a3b8',
          fontSize: 10
        },
        splitLine: { lineStyle: { type: 'dashed', opacity: 0.15 } },
        axisLine: { lineStyle: { color: '#334155' } }
      },
      series: [{
        type: 'bar',
        data: sessionChartData.map(s => ({
          value: s.expectancy,
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: s.expectancy >= 0
                ? [{ offset: 0, color: SESSIONS[s.key].color }, { offset: 1, color: `${SESSIONS[s.key].color}40` }]
                : [{ offset: 0, color: '#f87171' }, { offset: 1, color: 'rgba(248,113,113,0.3)' }]
            },
            borderRadius: [4, 4, 0, 0]
          }
        })),
        barWidth: '50%',
        label: {
          show: true,
          position: 'top',
          formatter: (p) => formatCurrency(p.value),
          color: '#e2e8f0',
          fontSize: 9
        }
      }]
    }

    return {
      sessionStats,
      hourlyOption,
      sessionBarOption,
      sessionChartData,
      bestSession: sessionChartData[0]?.key || null,
      worstSession: sessionChartData[sessionChartData.length - 1]?.key || null
    }
  }, [trades])

  if (!analysis) return null

  const { sessionStats, hourlyOption, sessionBarOption, sessionChartData, bestSession, worstSession } = analysis

  const SessionCard = ({ sessionKey, session }) => {
    const s = sessionStats[sessionKey]
    const info = SESSIONS[sessionKey]
    const isBest = bestSession === sessionKey
    const isWorst = worstSession === sessionKey

    return (
      <MotionBox
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        p={4}
        bg="blackAlpha.400"
        borderRadius="xl"
        border="2px solid"
        borderColor={isBest ? 'green.500' : isWorst ? 'red.500' : 'gray.700'}
        transition="all 0.2s"
        _hover={{ borderColor: info.color }}
      >
        <VStack spacing={3} align="stretch">
          <HStack justify="space-between">
            <HStack>
              <Box w="12px" h="12px" bg={info.color} borderRadius="full" />
              <Text fontWeight="bold" color="white">{info.name}</Text>
            </HStack>
            {isBest && <Badge colorScheme="green" fontSize="xs">Mejor</Badge>}
            {isWorst && <Badge colorScheme="red" fontSize="xs">Peor</Badge>}
          </HStack>

          <Text fontSize="xs" color="gray.500">{info.cities}</Text>

          <Box textAlign="center" py={2}>
            <Text
              fontSize="2xl"
              fontWeight="bold"
              color={s.expectancy >= 0 ? 'green.300' : 'red.300'}
            >
              {formatCurrency(s.expectancy)}
            </Text>
            <Text fontSize="xs" color="gray.400">por trade</Text>
          </Box>

          <SimpleGrid columns={2} spacing={2}>
            <Box textAlign="center" p={2} bg="blackAlpha.300" borderRadius="md">
              <Text fontSize="xs" color="gray.400">Trades</Text>
              <Text fontWeight="bold" color="white">{s.trades}</Text>
            </Box>
            <Box textAlign="center" p={2} bg="blackAlpha.300" borderRadius="md">
              <Text fontSize="xs" color="gray.400">Win Rate</Text>
              <Text fontWeight="bold" color={s.winRate >= 50 ? 'green.300' : 'yellow.300'}>
                {s.winRate.toFixed(1)}%
              </Text>
            </Box>
            <Box textAlign="center" p={2} bg="blackAlpha.300" borderRadius="md">
              <Text fontSize="xs" color="gray.400">Net</Text>
              <Text fontWeight="bold" color={s.net >= 0 ? 'green.300' : 'red.300'}>
                {formatCurrency(s.net)}
              </Text>
            </Box>
            <Box textAlign="center" p={2} bg="blackAlpha.300" borderRadius="md">
              <Text fontSize="xs" color="gray.400">% Total</Text>
              <Text fontWeight="bold" color="gray.300">
                {((s.trades / trades.length) * 100).toFixed(1)}%
              </Text>
            </Box>
          </SimpleGrid>
        </VStack>
      </MotionBox>
    )
  }

  return (
    <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
      {/* Session Cards */}
      <Card title="Rendimiento por Sesión de Trading">
        <VStack spacing={4} align="stretch">
          <Text fontSize="sm" color="gray.400">
            Análisis basado en hora UTC de cierre. Sesiones pueden overlappear.
          </Text>
          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
            {Object.keys(SESSIONS).map(key => (
              sessionStats[key].trades > 0 && (
                <SessionCard key={key} sessionKey={key} session={SESSIONS[key]} />
              )
            ))}
          </SimpleGrid>
        </VStack>
      </Card>

      {/* Charts */}
      <Card title="Distribución Horaria">
        <VStack spacing={4} align="stretch">
          <Box>
            <Text fontSize="sm" color="gray.400" mb={2}>Esperanza por Hora (UTC)</Text>
            <BaseEChart option={hourlyOption} height="200px" />
          </Box>

          <Box>
            <Text fontSize="sm" color="gray.400" mb={2}>Comparativa de Sesiones</Text>
            <BaseEChart option={sessionBarOption} height="180px" />
          </Box>

          {/* Session Overlap Info */}
          <HStack justify="center" spacing={4} pt={2}>
            {Object.values(SESSIONS).map(s => (
              <HStack key={s.name} spacing={1}>
                <Box w="8px" h="8px" bg={s.color} borderRadius="full" />
                <Text fontSize="xs" color="gray.500">{s.nameShort}</Text>
              </HStack>
            ))}
          </HStack>
        </VStack>
      </Card>
    </SimpleGrid>
  )
}
