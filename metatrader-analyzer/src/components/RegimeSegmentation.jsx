import React, { useMemo } from 'react'
import { SimpleGrid, Box, Table, Heading } from '@chakra-ui/react'

function toSessionLabel(d) {
  if (!d) return 'Desconocido'
  const date = d instanceof Date ? d : new Date(d)
  const h = date.getHours?.() || 0
  // Sesiones derivadas (aproximación UTC): Asia 0–8, Europa 8–16, US 13–20
  if (h >= 0 && h < 8) return 'Asia'
  if (h >= 8 && h < 16) return 'Europa'
  if (h >= 13 && h < 20) return 'US'
  return 'Off-hours'
}

export default function RegimeSegmentation({ trades = [], selectedStrategies = [] }) {
  const set = useMemo(() => new Set(selectedStrategies || []), [selectedStrategies])
  const filtered = useMemo(() => trades.filter(t => set.size === 0 || set.has(t.strategy)), [trades, set])

  const bySymbol = useMemo(() => {
    const m = new Map()
    for (const t of filtered) {
      const k = t.symbol || '—'
      const row = m.get(k) || { symbol: k, trades: 0, pnl: 0 }
      row.trades += 1
      row.pnl += Number(t.netProfit || 0)
      m.set(k, row)
    }
    return Array.from(m.values()).sort((a,b)=>b.pnl - a.pnl)
  }, [filtered])

  const bySession = useMemo(() => {
    const m = new Map()
    for (const t of filtered) {
      const k = t.session || toSessionLabel(t.closeTime || t.openTime)
      const row = m.get(k) || { session: k, trades: 0, pnl: 0 }
      row.trades += 1
      row.pnl += Number(t.netProfit || 0)
      m.set(k, row)
    }
    return Array.from(m.values()).sort((a,b)=>b.pnl - a.pnl)
  }, [filtered])

  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
      <Box>
        <Heading size="xs" mb={3} color="gray.400" textTransform="uppercase">Por símbolo</Heading>
        <Box overflowX="auto">
          <Table.Root size="sm" variant="outline" interactive>
            <Table.Header>
              <Table.Row bg="gray.900">
                <Table.ColumnHeader color="gray.400">Símbolo</Table.ColumnHeader>
                <Table.ColumnHeader color="gray.400" numeric>Trades</Table.ColumnHeader>
                <Table.ColumnHeader color="gray.400" numeric>PNL</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {bySymbol.map(r => (
                <Table.Row key={r.symbol} _hover={{ bg: 'whiteAlpha.100' }}>
                  <Table.Cell>{r.symbol}</Table.Cell>
                  <Table.Cell numeric>{r.trades}</Table.Cell>
                  <Table.Cell numeric color={r.pnl >= 0 ? 'green.400' : 'red.400'}>{r.pnl.toFixed(2)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Box>
      </Box>

      <Box>
        <Heading size="xs" mb={3} color="gray.400" textTransform="uppercase">Por sesión</Heading>
        <Box overflowX="auto">
          <Table.Root size="sm" variant="outline" interactive>
            <Table.Header>
              <Table.Row bg="gray.900">
                <Table.ColumnHeader color="gray.400">Sesión</Table.ColumnHeader>
                <Table.ColumnHeader color="gray.400" numeric>Trades</Table.ColumnHeader>
                <Table.ColumnHeader color="gray.400" numeric>PNL</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {bySession.map(r => (
                <Table.Row key={r.session} _hover={{ bg: 'whiteAlpha.100' }}>
                  <Table.Cell>{r.session}</Table.Cell>
                  <Table.Cell numeric>{r.trades}</Table.Cell>
                  <Table.Cell numeric color={r.pnl >= 0 ? 'green.400' : 'red.400'}>{r.pnl.toFixed(2)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Box>
      </Box>
    </SimpleGrid>
  )
}
