import React, { useMemo } from 'react'
import { SimpleGrid, Text, Stat, Box, Flex, Icon, Badge } from '@chakra-ui/react'
import { FiArrowUp, FiArrowDown, FiDollarSign, FiTrendingUp, FiCalendar } from 'react-icons/fi'
import Card from '../../components/ui/Card'
import { useRiskStore } from '../../store/useRiskStore'
import { formatCurrency } from '../../shared/config/format'

export default function RiskSummaryCards() {
  const { personalProfiles, fundedProfiles } = useRiskStore()

  const metrics = useMemo(() => {
    const allPersonal = personalProfiles || []
    const allFunded = fundedProfiles || []

    const totalPersonalBalance = allPersonal.reduce((sum, p) => sum + (Number(p.balance) || 0), 0)
    const totalFundedBalance = allFunded.reduce((sum, p) => sum + (Number(p.balance) || 0), 0)
    const totalCapital = totalPersonalBalance + totalFundedBalance

    const personalRisk = allPersonal.reduce((sum, p) => sum + ((Number(p.balance) || 0) * ((Number(p.riskPct) || 0) / 100)), 0)
    const fundedRisk = allFunded.reduce((sum, p) => sum + (Number(p.riskAmount) || ((Number(p.balance) || 0) * ((Number(p.riskPct) || 0) / 100))), 0)
    const totalRiskExposure = personalRisk + fundedRisk

    const totalCount = allPersonal.length + allFunded.length
    const avgRiskPct = totalCount > 0
      ? (allPersonal.reduce((s, p) => s + (Number(p.riskPct) || 0), 0) + allFunded.reduce((s, p) => s + (Number(p.riskPct) || 0), 0)) / totalCount
      : 0

    const totalDailyDD = allFunded.reduce((sum, p) => sum + (Number(p.dailyLossAmount) || 0), 0)

    const criticalCount = allPersonal.filter(p => p.riskLevel === 'critical' || Number(p.riskPct) > 2).length +
                         allFunded.filter(p => p.riskLevel === 'critical' || Number(p.riskPct) > 2).length

    return {
      totalCapital,
      totalRiskExposure,
      avgRiskPct,
      totalDailyDD,
      profileCount: totalCount,
      criticalCount
    }
  }, [personalProfiles, fundedProfiles])

  const riskStatus = metrics.avgRiskPct > 2 ? 'critical' : metrics.avgRiskPct > 1 ? 'warning' : 'healthy'
  const riskColor = riskStatus === 'critical' ? 'red' : riskStatus === 'warning' ? 'orange' : 'green'

  return (
    <SimpleGrid columns={{ base: 2, md: 2, lg: 4 }} spacing={6}>
      <Card
        bgGradient="linear(to-br, gray.900, gray.800)"
        border="1px solid"
        borderColor="blue.500"
        _hover={{ borderColor: 'blue.400', transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
        <Flex align="center" gap={3}>
          <Box p={2} bg="blue.900" borderRadius="lg" flexShrink={0}>
            <Icon as={FiDollarSign} boxSize={5} color="blue.300" />
          </Box>
          <Stat.Root pl={1}>
            <Stat.Label fontSize="xs" color="gray.400">Capital Total</Stat.Label>
            <Stat.ValueText fontSize="xl" fontWeight="bold" color="white">{formatCurrency(metrics.totalCapital)}</Stat.ValueText>
            <Stat.HelpText fontSize="xs" color="gray.500">{metrics.profileCount} cuentas</Stat.HelpText>
          </Stat.Root>
        </Flex>
      </Card>

      <Card
        bgGradient="linear(to-br, gray.900, gray.800)"
        border="1px solid"
        borderColor={`${riskColor}.500`}
        _hover={{ borderColor: `${riskColor}.400`, transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
        <Flex align="center" gap={3}>
          <Box p={2} bg={`${riskColor}.900`} borderRadius="lg" flexShrink={0}>
            <Icon as={FiTrendingUp} boxSize={5} color={`${riskColor}.300`} />
          </Box>
          <Stat.Root pl={1}>
            <Stat.Label fontSize="xs" color="gray.400">Exposición</Stat.Label>
            <Stat.ValueText fontSize="xl" fontWeight="bold" color={`${riskColor}.300`}>{formatCurrency(metrics.totalRiskExposure)}</Stat.ValueText>
            <Stat.HelpText fontSize="xs" color="gray.500">
              {metrics.totalCapital > 0 ? ((metrics.totalRiskExposure / metrics.totalCapital) * 100).toFixed(1) : 0}%
            </Stat.HelpText>
          </Stat.Root>
        </Flex>
      </Card>

      <Card
        bgGradient="linear(to-br, gray.900, gray.800)"
        border="1px solid"
        borderColor="purple.500"
        _hover={{ borderColor: 'purple.400', transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
        <Flex align="center" gap={3}>
          <Box p={2} bg="purple.900" borderRadius="lg" flexShrink={0}>
            <Icon as={metrics.avgRiskPct > 2 ? FiArrowUp : FiArrowDown} boxSize={5} color={metrics.avgRiskPct > 2 ? 'red.300' : 'green.300'} />
          </Box>
          <Stat.Root pl={1}>
            <Stat.Label fontSize="xs" color="gray.400">Riesgo Promedio</Stat.Label>
            <Stat.ValueText fontSize="xl" fontWeight="bold" color={metrics.avgRiskPct > 2 ? 'red.300' : 'green.300'}>
              {metrics.avgRiskPct.toFixed(2)}%
            </Stat.ValueText>
            <Flex align="center" gap={1}>
              <Badge colorScheme={riskColor} size="sm">{riskStatus}</Badge>
            </Flex>
          </Stat.Root>
        </Flex>
      </Card>

      <Card
        bgGradient="linear(to-br, gray.900, gray.800)"
        border="1px solid"
        borderColor="orange.500"
        _hover={{ borderColor: 'orange.400', transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
        <Flex align="center" gap={3}>
          <Box p={2} bg="orange.900" borderRadius="lg" flexShrink={0}>
            <Icon as={FiCalendar} boxSize={5} color="orange.300" />
          </Box>
          <Stat.Root pl={1}>
            <Stat.Label fontSize="xs" color="gray.400">Límite Diario</Stat.Label>
            <Stat.ValueText fontSize="xl" fontWeight="bold" color="orange.300">{formatCurrency(metrics.totalDailyDD)}</Stat.ValueText>
            <Stat.HelpText fontSize="xs" color="gray.500">Fondeo</Stat.HelpText>
          </Stat.Root>
        </Flex>
      </Card>
    </SimpleGrid>
  )
}