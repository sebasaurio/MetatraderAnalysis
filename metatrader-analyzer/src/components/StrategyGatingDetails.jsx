import React, { useMemo } from 'react'
import { Dialog, Button, Text, Heading, Badge, SimpleGrid, Table, HStack, VStack, Box } from '@chakra-ui/react'
import Card from './ui/Card'
import { getAlertThresholds } from '../shared/config/alerts'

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

function assessDrawdown(maxDdAbs, trades, TH) {
  const base = median(trades.map(t => Math.abs(Number(t.netProfit || 0)))) || 1
  const dd = Math.abs(Number(maxDdAbs || 0))
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.critical) return 'critical'
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.warning) return 'warning'
  return 'ok'
}

function getBadgeColorScheme(level) {
  if (level === 'critical') return 'red'
  if (level === 'warning') return 'yellow'
  return 'green'
}

export default function StrategyGatingDetails({ strategy, stats, trades = [], onClose }) {
  const TH = useMemo(() => getAlertThresholds(), [])
  const wrLevel = assessWinRate(stats.winRate, TH)
  const pfLevel = assessProfitFactor(stats.profitFactor, TH)
  const ddLevel = assessDrawdown(stats.maxDdAbs, trades, TH)
  const medAbs = useMemo(() => median(trades.map(t => Math.abs(Number(t.netProfit || 0)))) || 1, [trades])
  const ddMultiple = stats.maxDdAbs > 0 ? (stats.maxDdAbs / medAbs) : 0
  const recent = useMemo(() => trades.slice().sort((a,b)=>{
    const ta = (a.closeTime || a.openTime || 0).getTime?.() || 0
    const tb = (b.closeTime || b.openTime || 0).getTime?.() || 0
    return tb - ta
  }).slice(0, 12), [trades])

  return (
    <Dialog.Root open={true} onOpenChange={(e) => !e.open && onClose()} size="xl">
      <Dialog.Backdrop />
      <Dialog.Positioner>
        <Dialog.Content bg="gray.900" borderColor="gray.700">
          <Dialog.Header>
            <Dialog.Title color="white">Detalles de gating · {strategy}</Dialog.Title>
            <Dialog.CloseTrigger color="gray.400" onClick={onClose} />
          </Dialog.Header>
          <Dialog.Body>
            <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
              <Card title="Umbrales y severidad">
                <SimpleGrid columns={2} gap={4}>
                  <Box>
                    <Text fontSize="xs" color="gray.400">Win Rate</Text>
                    <HStack>
                      <Text fontSize="lg" fontWeight="bold" color="white">{(stats.winRate * 100).toFixed(1)}%</Text>
                      <Badge colorScheme={getBadgeColorScheme(wrLevel)}>{wrLevel}</Badge>
                    </HStack>
                    <Text fontSize="xs" color="gray.500">warning &lt; {TH.winRatePct.warning}% · critical &lt; {TH.winRatePct.critical}%</Text>
                  </Box>
                  <Box>
                    <Text fontSize="xs" color="gray.400">Profit Factor</Text>
                    <HStack>
                      <Text fontSize="lg" fontWeight="bold" color="white">{Number.isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '∞'}</Text>
                      <Badge colorScheme={getBadgeColorScheme(pfLevel)}>{pfLevel}</Badge>
                    </HStack>
                    <Text fontSize="xs" color="gray.500">warning &lt; {TH.profitFactor.warning} · critical &lt; {TH.profitFactor.critical}</Text>
                  </Box>
                  <Box>
                    <Text fontSize="xs" color="gray.400">Max Drawdown</Text>
                    <HStack>
                      <Text fontSize="lg" fontWeight="bold" color="white">{(stats.maxDdAbs || 0).toFixed(2)}</Text>
                      <Badge colorScheme={getBadgeColorScheme(ddLevel)}>{ddLevel}</Badge>
                    </HStack>
                    <Text fontSize="xs" color="gray.500">warning ≥ {TH.drawdownMultipleOfMedianProfitAbs.warning}× med ({medAbs.toFixed(2)}) · critical ≥ {TH.drawdownMultipleOfMedianProfitAbs.critical}×</Text>
                  </Box>
                  <Box>
                    <Text fontSize="xs" color="gray.400">Expectancy</Text>
                    <Text fontSize="lg" fontWeight="bold" color={stats.expectancy >= 0 ? 'green.400' : 'red.400'}>{stats.expectancy.toFixed(2)}</Text>
                  </Box>
                  <Box>
                    <Text fontSize="xs" color="gray.400">Recovery Factor</Text>
                    <Text fontSize="lg" fontWeight="bold" color="white">{Number.isFinite(stats.recoveryFactor) ? stats.recoveryFactor.toFixed(2) : '∞'}</Text>
                  </Box>
                  <Box>
                    <Text fontSize="xs" color="gray.400">Ulcer Index</Text>
                    <Text fontSize="lg" fontWeight="bold" color="white">{(stats.ulcerIndexPct || 0).toFixed(2)}%</Text>
                  </Box>
                </SimpleGrid>
              </Card>

              <Card title="Trades recientes">
                <Box overflowX="auto">
                  <Table.Root size="sm" variant="outline">
                    <Table.Header>
                      <Table.Row bg="gray.900">
                        <Table.ColumnHeader color="gray.400">Fecha</Table.ColumnHeader>
                        <Table.ColumnHeader color="gray.400">Símbolo</Table.ColumnHeader>
                        <Table.ColumnHeader color="gray.400" numeric>PNL</Table.ColumnHeader>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {recent.map((t, idx) => (
                        <Table.Row key={`${t.ticket || idx}`} _hover={{ bg: 'whiteAlpha.100' }}>
                          <Table.Cell>{(t.closeTime || t.openTime)?.toLocaleString?.() || ''}</Table.Cell>
                          <Table.Cell>{t.symbol || ''}</Table.Cell>
                          <Table.Cell numeric color={(t.netProfit || 0) >= 0 ? 'green.400' : 'red.400'}>{Number(t.netProfit || 0).toFixed(2)}</Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Root>
                </Box>
                <Text fontSize="xs" color="gray.500" mt={2}>DD múltiplo vs mediana: {ddMultiple.toFixed(2)}× ({medAbs.toFixed(2)})</Text>
              </Card>
            </SimpleGrid>
          </Dialog.Body>
          <Dialog.Footer>
             <Button onClick={onClose}>Cerrar</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  )
}