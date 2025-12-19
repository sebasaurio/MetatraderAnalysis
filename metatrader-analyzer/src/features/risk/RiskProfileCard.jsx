import React from 'react'
import { Box, Flex, Text, Badge, IconButton, Button, SimpleGrid, Progress } from '@chakra-ui/react'
import { FiEdit2, FiCopy, FiTrash2, FiActivity } from 'react-icons/fi'
import Card from '../../components/ui/Card'
import { formatCurrency } from '../../shared/config/format'

export default function RiskProfileCard({ profile, type, onEdit, onDelete, onDuplicate, onSimulate }) {
  const isFunded = type === 'funded'
  
  // Safe defaults
  const riskPct = Number(profile.riskPct) || 0
  const riskLevel = profile.riskLevel || 'low'
  
  const riskColor = 
    riskLevel === 'critical' ? 'red' :
    riskLevel === 'high' ? 'orange' :
    riskLevel === 'medium' ? 'yellow' : 'green'

  return (
    <Card 
      borderTopWidth="4px" 
      borderTopColor={`${riskColor}.400`}
      transition="all 0.2s"
      _hover={{ transform: 'translateY(-4px)', boxShadow: 'lg' }}
    >
      <Flex justify="space-between" align="start" mb={4}>
        <Box>
          <Flex align="center" gap={2} mb={1}>
            <Text fontWeight="bold" fontSize="lg" noOfLines={1} title={profile.name}>{profile.name}</Text>
            {isFunded && <Badge colorScheme="purple" variant="subtle">Fondeo</Badge>}
          </Flex>
          <Flex align="center" gap={2}>
            <Badge colorScheme={riskColor}>{riskLevel.toUpperCase()}</Badge>
            <Text fontSize="sm" color="gray.400">{profile.instrument || 'EURUSD'}</Text>
          </Flex>
        </Box>
        <Flex gap={1}>
          <IconButton size="xs" icon={<FiCopy />} aria-label="Duplicar" onClick={() => onDuplicate(profile.id, type)} variant="ghost" />
          <IconButton size="xs" icon={<FiEdit2 />} aria-label="Editar" onClick={() => onEdit(profile.id, type)} variant="ghost" />
          <IconButton size="xs" icon={<FiTrash2 />} aria-label="Eliminar" onClick={() => onDelete(profile.id, type)} colorScheme="red" variant="ghost" />
        </Flex>
      </Flex>

      <SimpleGrid columns={2} spacing={4} mb={4}>
        <Box>
          <Text fontSize="xs" color="gray.500">Balance</Text>
          <Text fontWeight="semibold">{formatCurrency(profile.balance)}</Text>
        </Box>
        <Box>
          <Text fontSize="xs" color="gray.500">Riesgo / Trade</Text>
          <Text fontWeight="semibold">{riskPct}%</Text>
        </Box>
        <Box>
            <Text fontSize="xs" color="gray.500">Stop Loss</Text>
            <Text>{profile.stopPips} pips</Text>
        </Box>
        <Box>
            <Text fontSize="xs" color="gray.500">Apalancamiento</Text>
            <Text>1:{profile.leverage || 100}</Text>
        </Box>
        {isFunded && (
             <Box>
             <Text fontSize="xs" color="gray.500">Max DD</Text>
             <Text color="red.300">{formatCurrency(profile.totalDdAmount)}</Text>
           </Box>
        )}
      </SimpleGrid>

      {/* Visual Risk Meter */}
      <Box mb={4}>
        <Flex justify="space-between" mb={1}>
            <Text fontSize="xs" color="gray.500">Intensidad de Riesgo</Text>
            <Text fontSize="xs" fontWeight="bold" color={`${riskColor}.300`}>{riskPct}%</Text>
        </Flex>
        {/* Assume 2% is "full" bar for visual scale usually, but let's cap at 5% */}
        <Progress.Root value={Math.min(riskPct * 20, 100)} size="xs" colorScheme={riskColor} borderRadius="full">
            <Progress.Track bg="whiteAlpha.100">
                <Progress.Range />
            </Progress.Track>
        </Progress.Root>
      </Box>

      <Button 
        w="full" 
        size="sm" 
        variant="outline" 
        onClick={() => onSimulate(profile)}
        _hover={{ bg: 'whiteAlpha.100' }}
      >
        <Box as="span" mr={2}><FiActivity /></Box>
        Simular Escenario
      </Button>
    </Card>
  )
}
