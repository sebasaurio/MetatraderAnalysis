import React, { useState } from 'react'
import { Box, Flex, Text, Badge, IconButton, Button, Table, Icon, Progress } from '@chakra-ui/react'
import { FiEdit2, FiCopy, FiTrash2, FiActivity, FiTrendingUp, FiTrendingDown, FiArrowUp, FiArrowDown } from 'react-icons/fi'
import { formatCurrency } from '../../shared/config/format'

export default function RiskProfileTable({ profiles, onEdit, onDelete, onDuplicate, onSimulate, highlightProfileId }) {
  const [sortField, setSortField] = useState('updated')
  const [sortDir, setSortDir] = useState('desc')

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const sortedProfiles = React.useMemo(() => {
    const sorted = [...profiles]
    sorted.sort((a, b) => {
      let valA, valB
      switch (sortField) {
        case 'name': valA = a.name || ''; valB = b.name || ''; break
        case 'balance': valA = Number(a.balance)||0; valB = Number(b.balance)||0; break
        case 'risk': valA = Number(a.riskPct)||0; valB = Number(b.riskPct)||0; break
        case 'type': valA = a.type || ''; valB = b.type || ''; break
        default: valA = a.updatedAt ? new Date(a.updatedAt) : new Date(0); valB = b.updatedAt ? new Date(b.updatedAt) : new Date(0)
      }
      if (valA < valB) return sortDir === 'asc' ? -1 : 1
      if (valA > valB) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return sorted
  }, [profiles, sortField, sortDir])

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null
    return <Box as="span" ml={1}>{sortDir === 'asc' ? <FiArrowUp size={10} /> : <FiArrowDown size={10} />}</Box>
  }

  const riskColor = (pct) => {
    const n = Number(pct)||0
    if (n > 2) return 'red'
    if (n > 1) return 'orange'
    return 'green'
  }

  return (
    <Box overflowX="auto" bg="gray.900" borderRadius="lg" border="1px solid" borderColor="whiteAlpha.200">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row bg="blackAlpha.400">
            <Table.ColumnHeader cursor="pointer" onClick={() => handleSort('name')} color="gray.300" _hover={{ color: 'white' }}>
              Nombre <SortIcon field="name" />
            </Table.ColumnHeader>
            <Table.ColumnHeader cursor="pointer" onClick={() => handleSort('type')} color="gray.300" _hover={{ color: 'white' }}>
              Tipo <SortIcon field="type" />
            </Table.ColumnHeader>
            <Table.ColumnHeader cursor="pointer" onClick={() => handleSort('balance')} color="gray.300" _hover={{ color: 'white' }} textAlign="right">
              Balance <SortIcon field="balance" />
            </Table.ColumnHeader>
            <Table.ColumnHeader cursor="pointer" onClick={() => handleSort('risk')} color="gray.300" _hover={{ color: 'white' }} textAlign="right">
              Riesgo <SortIcon field="risk" />
            </Table.ColumnHeader>
            <Table.ColumnHeader textAlign="right" color="gray.300">Stop</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="right" color="gray.300">Apalanc.</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="center" color="gray.300">Estado</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="center" color="gray.300">Acciones</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {sortedProfiles.map(profile => {
            const isFunded = profile.type === 'funded'
            const riskPct = Number(profile.riskPct) || 0
            const riskLvl = profile.riskLevel || 'low'
            const col = riskColor(riskPct)
            const highlighted = profile.id === highlightProfileId
            return (
              <Table.Row
                key={profile.id}
                bg={highlighted ? 'blue.900' : undefined}
                borderColor={highlighted ? 'blue.400' : 'transparent'}
                _hover={{ bg: 'whiteAlpha.100', cursor: 'pointer' }}
                onClick={() => onEdit(profile.id, profile.type)}
                transition="all 0.15s"
              >
                <Table.Cell>
                  <Text fontWeight="semibold" color="white" noOfLines={1} maxW="150px">{profile.name}</Text>
                  <Text fontSize="xs" color="gray.500">{profile.instrument || 'EURUSD'}</Text>
                </Table.Cell>
                <Table.Cell>
                  {isFunded
                    ? <Badge colorScheme="purple" variant="subtle" fontSize="xs">Fondeo</Badge>
                    : <Badge colorScheme="blue" variant="subtle" fontSize="xs">Personal</Badge>
                  }
                </Table.Cell>
                <Table.Cell textAlign="right">
                  <Text fontWeight="semibold" color="white">{formatCurrency(profile.balance)}</Text>
                </Table.Cell>
                <Table.Cell textAlign="right">
                  <Flex align="center" justify="flex-end" gap={1}>
                    <Icon as={riskPct > 2 ? FiTrendingUp : riskPct > 1 ? FiActivity : FiTrendingDown} color={`${col}.400`} boxSize={3} />
                    <Text fontWeight="bold" color={`${col}.300`}>{riskPct}%</Text>
                  </Flex>
                </Table.Cell>
                <Table.Cell textAlign="right">
                  <Text fontSize="sm">{profile.stopPips || 0} pips</Text>
                </Table.Cell>
                <Table.Cell textAlign="right">
                  <Text fontSize="sm">1:{profile.leverage || 100}</Text>
                </Table.Cell>
                <Table.Cell textAlign="center">
                  <Badge colorScheme={riskColor(riskPct)} variant="solid" fontSize="xs">{riskLvl.toUpperCase()}</Badge>
                </Table.Cell>
                <Table.Cell>
                  <Flex gap={1} justify="center" onClick={e => e.stopPropagation()}>
                    <IconButton size="xs" variant="ghost" onClick={() => onDuplicate(profile.id, profile.type)} aria-label="Duplicar">
                      <FiCopy />
                    </IconButton>
                    <IconButton size="xs" variant="ghost" onClick={() => onEdit(profile.id, profile.type)} aria-label="Editar" color="blue.300">
                      <FiEdit2 />
                    </IconButton>
                    <IconButton size="xs" variant="ghost" onClick={() => onDelete(profile.id, profile.type)} colorScheme="red" aria-label="Eliminar">
                      <FiTrash2 />
                    </IconButton>
                  </Flex>
                </Table.Cell>
              </Table.Row>
            )
          })}
        </Table.Body>
      </Table.Root>
    </Box>
  )
}
