import React from 'react'
import { Box, Table, Text, Flex } from '@chakra-ui/react'

export default function ExpectancyMatrix({ currentWinRate, currentRR }) {
  const winRates = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
  const rrs = [0.5, 1, 1.5, 2, 2.5, 3, 3.5]

  const calculateExpectancy = (winRate, rr) => {
    // Exp = (Win% * Reward) - (Loss% * Risk)
    // Assuming Risk = 1
    return (winRate * rr) - ((1 - winRate) * 1)
  }

  const getCellColor = (exp) => {
    if (exp > 0.5) return 'green.200'
    if (exp > 0) return 'green.100'
    if (exp === 0) return 'yellow.100'
    if (exp >= -0.2) return 'red.100'
    return 'red.200'
  }

  // Helper to check if current stats fall into this cell's "zone"
  // This is a simple approximation for highlighting
  const isCurrent = (wr, rr) => {
    if (currentWinRate == null || currentRR == null) return false
    
    // Check if within +/- 5% for Win Rate and +/- 0.25 for RR
    const wrDiff = Math.abs(currentWinRate - wr)
    const rrDiff = Math.abs(currentRR - rr)
    
    return wrDiff < 0.05 && rrDiff < 0.25
  }

  return (
    <Box overflowX="auto" p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
      <Text fontSize="md" fontWeight="bold" mb={4} textAlign="center">Matriz de Esperanza Matemática</Text>
      <Table.Root size="sm" variant="simple" css={{ tableLayout: 'fixed' }}>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader colSpan={2} textAlign="center" borderBottom="2px solid" borderColor="var(--border)">
              Probabilidad
            </Table.ColumnHeader>
            <Table.ColumnHeader colSpan={7} textAlign="center" borderBottom="2px solid" borderColor="var(--border)">
              Relación Riesgo / Beneficio (R:R)
            </Table.ColumnHeader>
          </Table.Row>
          <Table.Row>
            <Table.ColumnHeader textAlign="center" bg="blue.900" color="white" width="60px">% Gana</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="center" bg="red.900" color="white" width="60px">% Pierde</Table.ColumnHeader>
            {rrs.map(rr => (
              <Table.ColumnHeader key={rr} textAlign="center" bg="gray.800" color="gray.300">
                {rr}
              </Table.ColumnHeader>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {winRates.map(wr => {
            const lossRate = 1 - wr
            return (
              <Table.Row key={wr}>
                <Table.Cell textAlign="center" fontWeight="bold" bg="blue.50" color="blue.900">
                  {(wr * 100).toFixed(0)}%
                </Table.Cell>
                <Table.Cell textAlign="center" fontWeight="bold" bg="red.50" color="red.900">
                  {(lossRate * 100).toFixed(0)}%
                </Table.Cell>
                {rrs.map(rr => {
                  const exp = calculateExpectancy(wr, rr)
                  const isActive = isCurrent(wr, rr)
                  return (
                    <Table.Cell 
                      key={rr} 
                      textAlign="center" 
                      bg={getCellColor(exp)} 
                      color="gray.900"
                      border={isActive ? '3px solid' : '1px solid'}
                      borderColor={isActive ? 'blue.500' : 'gray.200'}
                      fontWeight={isActive ? 'extrabold' : 'normal'}
                      position="relative"
                    >
                      {exp.toFixed(2)}
                      {isActive && (
                        <Box 
                          position="absolute" 
                          top="0" 
                          left="0" 
                          right="0" 
                          bottom="0" 
                          bg="blue.400" 
                          opacity={0.2} 
                          pointerEvents="none" 
                        />
                      )}
                    </Table.Cell>
                  )
                })}
              </Table.Row>
            )
          })}
        </Table.Body>
      </Table.Root>
      
      {currentWinRate != null && currentRR != null && (
        <Flex justify="center" mt={4} gap={4} fontSize="sm" color="var(--muted)">
          <Text>
            Actual: 
            <Text as="span" fontWeight="bold" color="var(--text)" ml={1}>
              WR {(currentWinRate * 100).toFixed(1)}%
            </Text>
          </Text>
          <Text>
            R:R 
            <Text as="span" fontWeight="bold" color="var(--text)" ml={1}>
              {currentRR.toFixed(2)}
            </Text>
          </Text>
        </Flex>
      )}
      <Text fontSize="xs" color="gray.500" mt={4} textAlign="center">
        Esta matriz muestra la esperanza matemática teórica (en R-múltiplos) según Win Rate y Risk:Reward. 
        Las celdas verdes son zonas rentables. La celda resaltada indica dónde se sitúa tu sistema actual.
      </Text>
    </Box>
  )
}
