import React from 'react'
import { Box, Text, Badge, SimpleGrid, Table, HStack } from '@chakra-ui/react'
import Card from './ui/Card'
import TooltipIcon from './ui/TooltipIcon'

function getBadgeColorScheme(level) {
  if (level === 'critical') return 'red'
  if (level === 'warning') return 'yellow'
  return 'green'
}

export default function StrategyGatingDetails({ strategies = [], thresholds, selectedStrategies = [] }) {
  // Filter to show only selected strategies, or all if none selected (though usually selection is non-empty in this context)
  const visibleStrategies = selectedStrategies.length > 0 
    ? strategies.filter(s => selectedStrategies.includes(s.strategy))
    : strategies

  if (visibleStrategies.length === 0) return null

  return (
    <Card title="Detalles de Gating (Selección)">
      <Table.Root size="sm" variant="simple">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader color="gray.400">Estrategia</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" isNumeric>Win Rate</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" isNumeric>Profit Factor</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" isNumeric>Max DD</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" isNumeric>Score</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {visibleStrategies.map(s => (
            <Table.Row key={s.strategy} _hover={{ bg: 'whiteAlpha.50' }}>
              <Table.Cell fontWeight="bold">{s.strategy}</Table.Cell>
              
              <Table.Cell isNumeric>
                <HStack justify="end">
                    <Text>{(s.winRate * 100).toFixed(1)}%</Text>
                    <Badge size="sm" colorScheme={getBadgeColorScheme(s.wrLevel)} variant="subtle">
                        {s.wrLevel}
                    </Badge>
                </HStack>
              </Table.Cell>
              
              <Table.Cell isNumeric>
                <HStack justify="end">
                    <Text>{Number.isFinite(s.profitFactor) ? s.profitFactor.toFixed(2) : '∞'}</Text>
                    <Badge size="sm" colorScheme={getBadgeColorScheme(s.pfLevel)} variant="subtle">
                        {s.pfLevel}
                    </Badge>
                </HStack>
              </Table.Cell>
              
              <Table.Cell isNumeric>
                <HStack justify="end">
                    <Text>${s.maxDdAbs.toFixed(0)}</Text>
                    <Badge size="sm" colorScheme={getBadgeColorScheme(s.ddLevel)} variant="subtle">
                        {s.ddLevel}
                    </Badge>
                </HStack>
              </Table.Cell>

              <Table.Cell isNumeric fontWeight="bold" color="blue.300">
                {s.score.toFixed(1)}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      
      <Box mt={4} p={3} bg="whiteAlpha.50" borderRadius="md" fontSize="xs" color="gray.400">
        <Text mb={1}><strong>Criterios de Gating:</strong></Text>
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
            <Box>
                <Text color="gray.300">Win Rate</Text>
                Warning &lt; {thresholds?.winRatePct?.warning}% <br/>
                Critical &lt; {thresholds?.winRatePct?.critical}%
            </Box>
            <Box>
                <Text color="gray.300">Profit Factor</Text>
                Warning &lt; {thresholds?.profitFactor?.warning} <br/>
                Critical &lt; {thresholds?.profitFactor?.critical}
            </Box>
            <Box>
                <Text color="gray.300">Max DD (vs Median Profit)</Text>
                Warning ≥ {thresholds?.drawdownMultipleOfMedianProfitAbs?.warning}x <br/>
                Critical ≥ {thresholds?.drawdownMultipleOfMedianProfitAbs?.critical}x
            </Box>
        </SimpleGrid>
      </Box>
    </Card>
  )
}
