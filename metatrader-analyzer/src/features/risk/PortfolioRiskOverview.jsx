import React, { useMemo } from 'react'
import { SimpleGrid, Text, Box, Flex, Icon, Progress, Badge } from '@chakra-ui/react'
import { FiTarget, FiAlertTriangle, FiPieChart, FiTrendingDown, FiMaximize } from 'react-icons/fi'
import Card from '../../components/ui/Card'
import { useRiskStore } from '../../store/useRiskStore'
import { formatCurrency } from '../../shared/config/format'

export default function PortfolioRiskOverview() {
  const { personalProfiles, fundedProfiles } = useRiskStore()

  const metrics = useMemo(() => {
    const allPersonal = personalProfiles || []
    const allFunded = fundedProfiles || []

    const totalBalance = allPersonal.reduce((sum, p) => sum + (Number(p.balance) || 0), 0) +
                        allFunded.reduce((sum, p) => sum + (Number(p.balance) || 0), 0)

    // Total exposure in $
    const totalExposure = allPersonal.reduce((sum, p) => {
      return sum + ((Number(p.balance) || 0) * ((Number(p.riskPct) || 0) / 100))
    }, 0) + allFunded.reduce((sum, p) => {
      const riskAmt = Number(p.riskAmount) || ((Number(p.balance) || 0) * ((Number(p.riskPct) || 0) / 100))
      return sum + riskAmt
    }, 0)

    // Concentration risk — largest single account exposure as % of total
    const exposures = [
      ...allPersonal.map(p => ({ name: p.name, exposure: (Number(p.balance) || 0) * ((Number(p.riskPct) || 0) / 100) })),
      ...allFunded.map(p => ({ name: p.name, exposure: Number(p.riskAmount) || ((Number(p.balance) || 0) * ((Number(p.riskPct) || 0) / 100)) }))
    ]
    const maxExposure = exposures.reduce((max, e) => Math.max(max, e.exposure), 0)
    const concentrationRisk = totalBalance > 0 ? (maxExposure / totalBalance) * 100 : 0

    // Worst-case daily loss (funded only)
    const worstCaseDaily = allFunded.reduce((sum, p) => {
      return sum + ((Number(p.balance) || 0) * ((Number(p.dailyLossPct) || 0) / 100))
    }, 0)

    // Max drawdown at risk (funded only)
    const maxDDAtRisk = allFunded.reduce((sum, p) => {
      return sum + ((Number(p.balance) || 0) * ((Number(p.totalDdPct) || 0) / 100))
    }, 0)

    // Total margin required (rough estimate: balance / leverage per profile)
    const totalMargin = allPersonal.reduce((sum, p) => {
      const leverage = Number(p.leverage) || 100
      return sum + ((Number(p.balance) || 0) / leverage)
    }, 0) + allFunded.reduce((sum, p) => {
      const leverage = Number(p.leverage) || 100
      return sum + ((Number(p.balance) || 0) / leverage)
    }, 0)

    // Portfolio RoR estimate — weighted avg based on exposure
    const totalCount = allPersonal.length + allFunded.length
    const avgRiskPct = totalCount > 0
      ? (allPersonal.reduce((s, p) => s + (Number(p.riskPct) || 0), 0) + allFunded.reduce((s, p) => s + (Number(p.riskPct) || 0), 0)) / totalCount
      : 0

    return {
      totalBalance,
      totalExposure,
      concentrationRisk,
      worstCaseDaily,
      maxDDAtRisk,
      totalMargin,
      profileCount: totalCount,
      avgRiskPct
    }
  }, [personalProfiles, fundedProfiles])

  const concentrationColor = metrics.concentrationRisk > 30 ? 'red' : metrics.concentrationRisk > 20 ? 'orange' : 'green'
  const dailyColor = metrics.worstCaseDaily > 0 ? 'orange' : 'green'

  return (
    <SimpleGrid columns={{ base: 2, md: 3, lg: 5 }} spacing={6}>
      <Card
        bgGradient="linear(to-br, gray.900, gray.800)"
        border="1px solid"
        borderColor="cyan.500"
        _hover={{ borderColor: 'cyan.400', transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
        <Flex align="center" gap={3}>
          <Box p={2} bg="cyan.900" borderRadius="lg" flexShrink={0}>
            <Icon as={FiTarget} boxSize={5} color="cyan.300" />
          </Box>
          <Box flex={1} pl={1}>
            <Text fontSize="xs" color="gray.400">Exposición Total</Text>
            <Text fontSize="lg" fontWeight="bold" color="cyan.300">{formatCurrency(metrics.totalExposure)}</Text>
            <Text fontSize="xs" color="gray.500">
              {metrics.totalBalance > 0 ? ((metrics.totalExposure / metrics.totalBalance) * 100).toFixed(1) : 0}% del capital
            </Text>
          </Box>
        </Flex>
      </Card>

      <Card
        bgGradient="linear(to-br, gray.900, gray.800)"
        border="1px solid"
        borderColor={`${concentrationColor}.500`}
        _hover={{ borderColor: `${concentrationColor}.400`, transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
        <Flex align="center" gap={3}>
          <Box p={2} bg={`${concentrationColor}.900`} borderRadius="lg">
            <Icon as={FiPieChart} boxSize={5} color={`${concentrationColor}.300`} />
          </Box>
          <Box flex={1}>
            <Text fontSize="xs" color="gray.400">Concentración</Text>
            <Text fontSize="lg" fontWeight="bold" color={`${concentrationColor}.300`}>{metrics.concentrationRisk.toFixed(1)}%</Text>
            <Text fontSize="xs" color="gray.500">mayor cuenta</Text>
          </Box>
        </Flex>
      </Card>

      <Card
        bgGradient="linear(to-br, gray.900, gray.800)"
        border="1px solid"
        borderColor={`${dailyColor}.500`}
        _hover={{ borderColor: `${dailyColor}.400`, transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
        <Flex align="center" gap={3}>
          <Box p={2} bg={`${dailyColor}.900`} borderRadius="lg">
            <Icon as={FiTrendingDown} boxSize={5} color={`${dailyColor}.300`} />
          </Box>
          <Box flex={1}>
            <Text fontSize="xs" color="gray.400">Peor Caso Diario</Text>
            <Text fontSize="lg" fontWeight="bold" color={`${dailyColor}.300`}>{formatCurrency(metrics.worstCaseDaily)}</Text>
            <Text fontSize="xs" color="gray.500">fondeo</Text>
          </Box>
        </Flex>
      </Card>

      <Card
        bgGradient="linear(to-br, gray.900, gray.800)"
        border="1px solid"
        borderColor="red.500"
        _hover={{ borderColor: 'red.400', transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
        <Flex align="center" gap={3}>
          <Box p={2} bg="red.900" borderRadius="lg">
            <Icon as={FiAlertTriangle} boxSize={5} color="red.300" />
          </Box>
          <Box flex={1}>
            <Text fontSize="xs" color="gray.400">DD en Riesgo</Text>
            <Text fontSize="lg" fontWeight="bold" color="red.300">{formatCurrency(metrics.maxDDAtRisk)}</Text>
            <Text fontSize="xs" color="gray.500">total fondeo</Text>
          </Box>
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
          <Box p={2} bg="purple.900" borderRadius="lg">
            <Icon as={FiMaximize} boxSize={5} color="purple.300" />
          </Box>
          <Box flex={1}>
            <Text fontSize="xs" color="gray.400">Margen Requerido</Text>
            <Text fontSize="lg" fontWeight="bold" color="purple.300">{formatCurrency(metrics.totalMargin)}</Text>
            <Text fontSize="xs" color="gray.500">estimado</Text>
          </Box>
        </Flex>
      </Card>
    </SimpleGrid>
  )
}
