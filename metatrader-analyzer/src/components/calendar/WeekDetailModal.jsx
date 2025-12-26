import { format } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { BaseEChart } from '../charts/BaseEChart'
import { 
  Dialog,
  Box, 
  Flex, 
  Text, 
  NativeSelect, 
  Button, 
  ButtonGroup, 
  SimpleGrid, 
  Table, 
  Badge,
  HStack,
  VStack
} from '@chakra-ui/react'
import { fmtCurrency, buildDayHistogram, buildSparklineData, buildWeekDailyPnl, buildWeekDailyStack } from './utils'
import { COLORS } from '../../shared/constants/colors'
import { useMemo } from 'react'

export default function WeekDetailModal({
  weekDetail,
  onClose,
  weekFilter,
  setWeekFilter,
  weekChartMode,
  setWeekChartMode,
  weekStackMode,
  setWeekStackMode,
  isWeekCompact,
  setIsWeekCompact,
}) {
  // Filter trades
  const filteredTrades = useMemo(() => {
    if (!weekDetail?.items) return []
    return weekDetail.items.filter(t => 
      (!weekFilter?.symbol || t.symbol === weekFilter.symbol) && 
      (!weekFilter?.strategy || t.strategy === weekFilter.strategy)
    )
  }, [weekDetail, weekFilter])

  // Calculate metrics
  const metrics = useMemo(() => {
    if (!filteredTrades.length) return null
    const wins = filteredTrades.filter(t => (t.netProfit || 0) > 0)
    const losses = filteredTrades.filter(t => (t.netProfit || 0) < 0)
    const totalPnl = filteredTrades.reduce((acc, t) => acc + (t.netProfit || 0), 0)
    const totalWins = wins.reduce((acc, t) => acc + (t.netProfit || 0), 0)
    const totalLosses = losses.reduce((acc, t) => acc + (t.netProfit || 0), 0)
    
    const winRate = filteredTrades.length ? wins.length / filteredTrades.length : 0
    const profitFactor = Math.abs(totalLosses) > 0 ? totalWins / Math.abs(totalLosses) : Infinity
    const avgWin = wins.length ? totalWins / wins.length : 0
    const avgLoss = losses.length ? totalLosses / losses.length : 0
    const largestWin = wins.length ? Math.max(...wins.map(t => t.netProfit || 0)) : 0
    const largestLoss = losses.length ? Math.min(...losses.map(t => t.netProfit || 0)) : 0
    const expectancy = filteredTrades.length ? totalPnl / filteredTrades.length : 0

    return {
      totalPnl,
      winRate,
      profitFactor,
      avgWin,
      avgLoss,
      largestWin,
      largestLoss,
      expectancy,
      count: filteredTrades.length
    }
  }, [filteredTrades])

  // Extract unique symbols and strategies for filters
  const symbols = useMemo(() => Array.from(new Set((weekDetail?.items || []).map(t => t.symbol).filter(Boolean))), [weekDetail])
  const strategies = useMemo(() => Array.from(new Set((weekDetail?.items || []).map(t => t.strategy).filter(Boolean))), [weekDetail])

  if (!weekDetail) return null

  return (
    <Dialog.Root open={!!weekDetail} onOpenChange={(e) => !e.open && onClose()} size="xl" scrollBehavior="inside">
      <Dialog.Backdrop backdropFilter="blur(4px)" />
      <Dialog.Positioner>
        <Dialog.Content bg="var(--bg)" borderColor="var(--border)" borderWidth="1px" color="var(--text)" maxWidth="900px">
          <Dialog.Header borderBottomWidth="1px" borderColor="var(--border)" pb={4}>
            <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
              <Box>
                <Dialog.Title fontSize="lg" fontWeight="bold">
                  Semana {weekDetail.index} · {format(weekDetail.start, 'dd MMM', { locale: esLocale })} – {format(weekDetail.end, 'dd MMM', { locale: esLocale })}
                </Dialog.Title>
                <Text fontSize="sm" color="var(--muted)" mt={1}>
                  {metrics?.count || 0} operaciones · {weekDetail.days} días activos
                </Text>
              </Box>
              <Badge 
                fontSize="xl" 
                colorScheme={metrics?.totalPnl >= 0 ? 'green' : 'red'} 
                variant="solid" 
                px={3} 
                py={1} 
                borderRadius="md"
              >
                {metrics ? fmtCurrency(metrics.totalPnl) : '$0.00'}
              </Badge>
            </Flex>
            <Dialog.CloseTrigger />
          </Dialog.Header>
          
          <Dialog.Body py={6}>
          {/* Filters */}
          <Flex gap={4} mb={6} wrap="wrap">
            <Box>
              <Text fontSize="xs" color="var(--muted)" mb={1}>Símbolo</Text>
              <NativeSelect.Root 
                size="sm" 
                width="150px"
              >
                <NativeSelect.Field
                  value={weekFilter?.symbol || ''} 
                  onChange={(e) => setWeekFilter && setWeekFilter({ ...(weekFilter||{}), symbol: e.target.value })}
                  bg="var(--panel)"
                  borderColor="var(--border)"
                  borderRadius="md"
                  _hover={{ borderColor: 'var(--accent)' }}
                >
                  <option value="">Todos</option>
                  {symbols.map(s => <option key={s} value={s}>{s}</option>)}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
            <Box>
              <Text fontSize="xs" color="var(--muted)" mb={1}>Estrategia</Text>
              <NativeSelect.Root 
                size="sm" 
                width="200px"
              >
                <NativeSelect.Field
                  value={weekFilter?.strategy || ''} 
                  onChange={(e) => setWeekFilter && setWeekFilter({ ...(weekFilter||{}), strategy: e.target.value })}
                  bg="var(--panel)"
                  borderColor="var(--border)"
                  borderRadius="md"
                  _hover={{ borderColor: 'var(--accent)' }}
                >
                  <option value="">Todas</option>
                  {strategies.map(s => <option key={s} value={s}>{s}</option>)}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
          </Flex>

          {/* Metrics Grid */}
          {metrics && (
            <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4} mb={8}>
              <Box bg="var(--panel)" p={3} borderRadius="md" border="1px solid" borderColor="var(--border)">
                <Text fontSize="xs" color="var(--muted)">Win Rate</Text>
                <Text fontSize="lg" fontWeight="bold">{(metrics.winRate * 100).toFixed(1)}%</Text>
                <Text fontSize="xs" color={metrics.expectancy >= 0 ? 'green.400' : 'red.400'}>
                  Exp: {fmtCurrency(metrics.expectancy)}
                </Text>
              </Box>
              <Box bg="var(--panel)" p={3} borderRadius="md" border="1px solid" borderColor="var(--border)">
                <Text fontSize="xs" color="var(--muted)">Profit Factor</Text>
                <Text fontSize="lg" fontWeight="bold">{isFinite(metrics.profitFactor) ? metrics.profitFactor.toFixed(2) : '∞'}</Text>
              </Box>
              <Box bg="var(--panel)" p={3} borderRadius="md" border="1px solid" borderColor="var(--border)">
                <Text fontSize="xs" color="var(--muted)">Avg Win / Loss</Text>
                <HStack>
                   <Text fontSize="sm" color="green.400">{fmtCurrency(metrics.avgWin)}</Text>
                   <Text fontSize="xs" color="var(--muted)">/</Text>
                   <Text fontSize="sm" color="red.400">{fmtCurrency(metrics.avgLoss)}</Text>
                </HStack>
              </Box>
              <Box bg="var(--panel)" p={3} borderRadius="md" border="1px solid" borderColor="var(--border)">
                <Text fontSize="xs" color="var(--muted)">Best / Worst</Text>
                <HStack>
                   <Text fontSize="sm" color="green.400">{fmtCurrency(metrics.largestWin)}</Text>
                   <Text fontSize="xs" color="var(--muted)">/</Text>
                   <Text fontSize="sm" color="red.400">{fmtCurrency(metrics.largestLoss)}</Text>
                </HStack>
              </Box>
            </SimpleGrid>
          )}

          {/* Chart Section */}
          <Box mb={8} bg="var(--panel)" p={4} borderRadius="lg" border="1px solid" borderColor="var(--border)">
            <Flex justify="space-between" align="center" mb={4} wrap="wrap" gap={2}>
              <Text fontWeight="bold" fontSize="md">Distribución Semanal</Text>
              <ButtonGroup size="xs" isAttached variant="outline">
                <Button 
                  onClick={() => setWeekChartMode && setWeekChartMode('hist')} 
                  colorScheme={weekChartMode==='hist' ? 'blue' : 'gray'}
                  isActive={weekChartMode==='hist'}
                  _active={{ bg: 'var(--accent)', borderColor: 'var(--accent)' }}
                >
                  Histograma
                </Button>
                <Button 
                  onClick={() => setWeekChartMode && setWeekChartMode('spark')} 
                  colorScheme={weekChartMode==='spark' ? 'blue' : 'gray'}
                  isActive={weekChartMode==='spark'}
                  _active={{ bg: 'var(--accent)', borderColor: 'var(--accent)' }}
                >
                  Sparkline
                </Button>
                <Button 
                  onClick={() => setWeekChartMode && setWeekChartMode('daily')} 
                  colorScheme={weekChartMode==='daily' ? 'blue' : 'gray'}
                  isActive={weekChartMode==='daily'}
                  _active={{ bg: 'var(--accent)', borderColor: 'var(--accent)' }}
                >
                  P/L por día
                </Button>
              </ButtonGroup>
            </Flex>

            <Box height="200px" width="100%">
              {weekChartMode === 'hist' ? (
                <BaseEChart option={{
                    tooltip: {
                        trigger: 'item',
                        backgroundColor: 'var(--panel)',
                        borderColor: 'var(--border)',
                        textStyle: { color: 'var(--text)' },
                        formatter: (params) => {
                            const d = params.data;
                            return `${fmtCurrency(d.start)} – ${fmtCurrency(d.end)}<br/>${d.value} Trades`;
                        }
                    },
                    grid: { top: 10, right: 10, bottom: 10, left: 10, containLabel: false },
                    xAxis: { type: 'category', show: false, data: buildDayHistogram(filteredTrades).map(d => d.bin) },
                    yAxis: { type: 'value', show: false },
                    series: [{
                        type: 'bar',
                        data: buildDayHistogram(filteredTrades).map(d => ({
                            value: d.count,
                            start: d.start,
                            end: d.end,
                            itemStyle: { color: d.center >= 0 ? 'var(--positive)' : 'var(--negative)' }
                        })),
                        barMaxWidth: 20
                    }]
                }} height="100%" />
              ) : weekChartMode === 'spark' ? (
                <BaseEChart option={{
                    tooltip: {
                        trigger: 'axis',
                        backgroundColor: 'var(--panel)',
                        borderColor: 'var(--border)',
                        textStyle: { color: 'var(--text)' },
                        formatter: (params) => {
                            const p = params[0];
                            return `${format(p.data.time, 'dd/MM HH:mm')}<br/>${fmtCurrency(p.value)} P/L`;
                        }
                    },
                    grid: { top: 10, right: 10, bottom: 10, left: 10, containLabel: false },
                    xAxis: { type: 'category', show: false, data: buildSparklineData(filteredTrades).map(d => d.idx) },
                    yAxis: { type: 'value', show: false },
                    series: [{
                        type: 'line',
                        data: buildSparklineData(filteredTrades).map(d => ({
                            value: d.pnl,
                            time: d.time
                        })),
                        smooth: true,
                        symbol: 'none',
                        lineStyle: { color: 'var(--accent)', width: 2 }
                    }]
                }} height="100%" />
              ) : (
                <>
                   {weekChartMode === 'daily' && (
                    <Flex justify="flex-end" mb={2}>
                       <HStack spacing={2}>
                          <Text fontSize="xs" color="var(--muted)">Apilar por:</Text>
                          <ButtonGroup size="xs" isAttached variant="outline">
                            <Button onClick={() => setWeekStackMode('none')} isActive={weekStackMode==='none'}>Ninguno</Button>
                            <Button onClick={() => setWeekStackMode('symbol')} isActive={weekStackMode==='symbol'}>Símbolo</Button>
                            <Button onClick={() => setWeekStackMode('strategy')} isActive={weekStackMode==='strategy'}>Estrategia</Button>
                          </ButtonGroup>
                       </HStack>
                    </Flex>
                   )}
                   <BaseEChart option={{
                        tooltip: {
                            trigger: 'axis',
                            backgroundColor: 'var(--panel)',
                            borderColor: 'var(--border)',
                            textStyle: { color: 'var(--text)' },
                            valueFormatter: (value) => fmtCurrency(value)
                        },
                        legend: { show: weekStackMode !== 'none', textStyle: { color: 'var(--text)' }, bottom: 0 },
                        grid: { top: 10, right: 10, bottom: 30, left: 10, containLabel: true },
                        xAxis: { 
                            type: 'category', 
                            data: (weekStackMode==='none' ? buildWeekDailyPnl(filteredTrades) : buildWeekDailyStack(filteredTrades, weekStackMode).data).map(d => d.label),
                            axisLabel: { color: 'var(--muted)', fontSize: 12 }
                        },
                        yAxis: { 
                            type: 'value',
                            axisLabel: { color: 'var(--muted)', fontSize: 12, formatter: (v) => fmtCurrency(v, 0) },
                            splitLine: { lineStyle: { color: 'var(--border)' } }
                        },
                        series: weekStackMode !== 'none' ? 
                            buildWeekDailyStack(filteredTrades, weekStackMode).categories.map((c, idx) => ({
                                name: c,
                                type: 'bar',
                                stack: 'pnl',
                                data: buildWeekDailyStack(filteredTrades, weekStackMode).data.map(d => d[c] || 0),
                                itemStyle: { color: COLORS[idx % COLORS.length] }
                            }))
                            :
                            [{
                                type: 'bar',
                                data: buildWeekDailyPnl(filteredTrades).map(d => ({
                                    value: d.pnl,
                                    itemStyle: { color: d.pnl >= 0 ? 'var(--positive)' : 'var(--negative)' }
                                })),
                                barMaxWidth: 40
                            }]
                   }} height="100%" />
                </>
              )}
            </Box>
          </Box>

          {/* Trades Table */}
          <Box>
             <Flex justify="space-between" align="center" mb={4}>
                <HStack>
                   <Text fontWeight="bold" fontSize="md">Detalle de Operaciones</Text>
                   <Badge colorScheme="blue" variant="subtle">{filteredTrades.length}</Badge>
                </HStack>
                
                {filteredTrades.length > 10 && (
                   <Button 
                      size="xs" 
                      onClick={() => setIsWeekCompact(!isWeekCompact)}
                      variant="ghost"
                      color="var(--muted)"
                      _hover={{ color: 'var(--text)' }}
                   >
                      {isWeekCompact ? 'Ver Todos' : 'Compactar'}
                   </Button>
                )}
             </Flex>

             <Box overflowX="auto" border="1px solid" borderColor="var(--border)" borderRadius="md">
                <Table.Root size="sm" variant="simple">
                   <Table.Header bg="var(--panel)">
                      <Table.Row>
                         <Table.ColumnHeader color="var(--muted)" borderColor="var(--border)">Símbolo</Table.ColumnHeader>
                         <Table.ColumnHeader color="var(--muted)" borderColor="var(--border)">Estrategia</Table.ColumnHeader>
                         <Table.ColumnHeader color="var(--muted)" borderColor="var(--border)">Apertura</Table.ColumnHeader>
                         <Table.ColumnHeader color="var(--muted)" borderColor="var(--border)">Cierre</Table.ColumnHeader>
                         <Table.ColumnHeader numeric color="var(--muted)" borderColor="var(--border)">P/L</Table.ColumnHeader>
                      </Table.Row>
                   </Table.Header>
                   <Table.Body>
                      {(filteredTrades.slice(0, isWeekCompact ? 10 : filteredTrades.length)).map((t, idx) => (
                         <Table.Row key={t.ticket || idx} _hover={{ bg: 'whiteAlpha.50' }}>
                            <Table.Cell fontWeight="medium" borderColor="var(--border)">{t.symbol}</Table.Cell>
                            <Table.Cell fontSize="xs" color="var(--muted)" borderColor="var(--border)">{t.strategy}</Table.Cell>
                            <Table.Cell fontSize="xs" color="var(--muted)" borderColor="var(--border)">{t.openTime ? format(t.openTime, 'dd/MM HH:mm') : ''}</Table.Cell>
                            <Table.Cell fontSize="xs" color="var(--muted)" borderColor="var(--border)">{t.closeTime ? format(t.closeTime, 'dd/MM HH:mm') : ''}</Table.Cell>
                            <Table.Cell numeric fontWeight="bold" borderColor="var(--border)" color={Number(t.netProfit || 0) >= 0 ? 'var(--positive)' : 'var(--negative)'}>
                               {fmtCurrency(Number(t.netProfit || 0))}
                            </Table.Cell>
                         </Table.Row>
                      ))}
                   </Table.Body>
                </Table.Root>
             </Box>
             {isWeekCompact && filteredTrades.length > 10 && (
                <Text fontSize="xs" color="var(--muted)" mt={2} textAlign="center">
                   Mostrando 10 de {filteredTrades.length} operaciones
                </Text>
             )}
          </Box>
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  )
}
