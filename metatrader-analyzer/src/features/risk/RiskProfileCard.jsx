import React from 'react'
import { Box, Flex, Text, Badge, IconButton, Button, SimpleGrid, Progress, Icon } from '@chakra-ui/react'
import { FiEdit2, FiCopy, FiTrash2, FiActivity, FiTrendingUp, FiTrendingDown } from 'react-icons/fi'
import Card from '../../components/ui/Card'
import { formatCurrency } from '../../shared/config/format'

export default function RiskProfileCard({ profile, type, onEdit, onDelete, onDuplicate, onSimulate, highlightProfileId }) {
  const isFunded = type === 'funded'

  const riskPct = Number(profile.riskPct) || 0
  const riskLevel = profile.riskLevel || 'low'

  const riskColor =
    riskLevel === 'critical' ? 'red' :
    riskLevel === 'high' ? 'orange' :
    riskLevel === 'medium' ? 'yellow' : 'green'

  const profit = Number(profile.balance) || 0
  const riskAmount = profit * (riskPct / 100)
  const riskDirection = riskPct > 2 ? 'up' : riskPct > 1 ? 'neutral' : 'down'

  const highlighted = profile.id === highlightProfileId

  return (
    <Card
      borderTopWidth="4px"
      borderTopColor={`${riskColor}.400`}
      borderColor={highlighted ? 'blue.400' : undefined}
      boxShadow={highlighted ? '0 0 20px rgba(59, 130, 246, 0.3)' : undefined}
      transition="all 0.3s"
      cursor="pointer"
      _hover={{
        transform: 'translateY(-4px)',
        boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
        borderColor: `${riskColor}.600`
      }}
      onClick={() => onEdit(profile.id, type)}
    >
      <Flex justify="space-between" align="start" mb={4}>
        <Box flex={1}>
          <Flex align="center" gap={2} mb={1}>
            <Text fontWeight="bold" fontSize="lg" noOfLines={1} title={profile.name} color="white">{profile.name}</Text>
            {isFunded && <Badge colorScheme="purple" variant="subtle" fontSize="xs">Fondeo</Badge>}
          </Flex>
          <Flex align="center" gap={2}>
            <Badge colorScheme={riskColor} variant="solid" fontSize="xs">{riskLevel.toUpperCase()}</Badge>
            <Text fontSize="sm" color="gray.400">{profile.instrument || 'EURUSD'}</Text>
          </Flex>
        </Box>
        <Flex gap={1} onClick={e => e.stopPropagation()}>
          <IconButton size="xs" variant="ghost" onClick={() => onDuplicate(profile.id, type)} aria-label="Duplicar">
            <FiCopy />
          </IconButton>
          <IconButton size="xs" variant="ghost" onClick={() => onEdit(profile.id, type)} aria-label="Editar" color="blue.300">
            <FiEdit2 />
          </IconButton>
          <IconButton size="xs" variant="ghost" onClick={() => onDelete(profile.id, type)} colorScheme="red" aria-label="Eliminar">
            <FiTrash2 />
          </IconButton>
        </Flex>
      </Flex>

      <SimpleGrid columns={2} spacing={4} mb={4}>
        <Box>
          <Text fontSize="xs" color="gray.500" mb={1}>Balance</Text>
          <Text fontSize="lg" fontWeight="bold" color="white">{formatCurrency(profile.balance)}</Text>
        </Box>
        <Box>
          <Text fontSize="xs" color="gray.500" mb={1}>Riesgo / Trade</Text>
          <Flex align="center" gap={1}>
            <Icon as={riskDirection === 'up' ? FiTrendingUp : riskDirection === 'down' ? FiTrendingDown : FiActivity} color={`${riskColor}.400`} boxSize={4} />
            <Text fontSize="lg" fontWeight="bold" color={`${riskColor}.300`}>{riskPct}%</Text>
          </Flex>
        </Box>
        <Box>
          <Text fontSize="xs" color="gray.500" mb={1}>Stop Loss</Text>
          <Text fontWeight="semibold">{profile.stopPips || 0} pips</Text>
        </Box>
        <Box>
          <Text fontSize="xs" color="gray.500" mb={1}>Apalancamiento</Text>
          <Text fontWeight="semibold">1:{profile.leverage || 100}</Text>
        </Box>
        {isFunded && (
          <Box>
            <Text fontSize="xs" color="gray.500" mb={1}>Max DD</Text>
            <Text color="red.300" fontWeight="semibold">{formatCurrency(profile.totalDdAmount)}</Text>
          </Box>
        )}
        {isFunded && (
          <Box>
            <Text fontSize="xs" color="gray.500" mb={1}>Límite Diario</Text>
            <Text color="orange.300" fontWeight="semibold">{formatCurrency(profile.dailyLossAmount)}</Text>
          </Box>
        )}
      </SimpleGrid>

      {/* Enhanced Risk Meter */}
      <Box mb={4}>
        <Flex justify="space-between" mb={2}>
          <Flex align="center" gap={2}>
            <Text fontSize="xs" color="gray.500">Intensidad</Text>
            <Icon as={riskDirection === 'up' ? FiTrendingUp : FiTrendingDown} color={`${riskColor}.400`} boxSize={3} />
          </Flex>
          <Text fontSize="xs" fontWeight="bold" color={`${riskColor}.300`}>{riskAmount.toFixed(0)}$ en riesgo</Text>
        </Flex>
        <Progress.Root value={Math.min(riskPct * 20, 100)} size="sm" borderRadius="full">
          <Progress.Track bg="gray.800" h="8px">
            <Progress.Range
              bgGradient={riskPct > 2 ? 'linear(to-r, red.600, red.400)' : riskPct > 1 ? 'linear(to-r, orange.600, orange.400)' : 'linear(to-r, green.600, green.400)'}
            />
          </Progress.Track>
        </Progress.Root>
      </Box>

      <Button
        w="full"
        size="md"
        variant="solid"
        colorScheme="blue"
        onClick={(e) => {
          e.stopPropagation()
          onSimulate(profile)
        }}
        _hover={{ transform: 'scale(1.02)' }}
        transition="all 0.2s"
      >
        <Box as="span" mr={2}><FiActivity /></Box>
        Simular Escenario
      </Button>
    </Card>
  )
}