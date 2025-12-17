import React, { useMemo } from 'react'
import { SimpleGrid, Text, Stat, Box, Flex, Icon } from '@chakra-ui/react'
import { FiArrowUp, FiArrowDown } from 'react-icons/fi'
import Card from '../../components/ui/Card'
import { useRiskStore } from '../../store/useRiskStore'
import { formatCurrency } from '../../shared/config/format'

export default function RiskSummaryCards() {
  const { personalProfiles, fundedProfiles } = useRiskStore()

  const metrics = useMemo(() => {
    // Combine profiles
    const allPersonal = personalProfiles || []
    const allFunded = fundedProfiles || []

    // Total Capital
    const totalPersonalBalance = allPersonal.reduce((sum, p) => sum + (Number(p.balance) || 0), 0)
    const totalFundedBalance = allFunded.reduce((sum, p) => sum + (Number(p.balance) || 0), 0)
    const totalCapital = totalPersonalBalance + totalFundedBalance

    // Risk Exposure (This assumes 1 trade open per profile for calculation, as a worst case single-shot exposure)
    // Formula: Balance * (Risk% / 100)
    const personalRisk = allPersonal.reduce((sum, p) => sum + ((Number(p.balance) || 0) * ((Number(p.riskPct) || 0) / 100)), 0)
    const fundedRisk = allFunded.reduce((sum, p) => sum + (Number(p.riskAmount) || ((Number(p.balance) || 0) * ((Number(p.riskPct) || 0) / 100))), 0)
    const totalRiskExposure = personalRisk + fundedRisk

    // Avg Risk %
    const totalCount = allPersonal.length + allFunded.length
    const avgRiskPct = totalCount > 0 
      ? (allPersonal.reduce((s, p) => s + (Number(p.riskPct) || 0), 0) + allFunded.reduce((s, p) => s + (Number(p.riskPct) || 0), 0)) / totalCount
      : 0

    // Funded Specific: Total Daily Drawdown available
    const totalDailyDD = allFunded.reduce((sum, p) => sum + (Number(p.dailyLossAmount) || 0), 0)

    return {
      totalCapital,
      totalRiskExposure,
      avgRiskPct,
      totalDailyDD,
      profileCount: totalCount
    }
  }, [personalProfiles, fundedProfiles])

  return (
    <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={4} mb={6}>
      <Card>
        <Stat.Root>
          <Stat.Label>Capital Total Gestionado</Stat.Label>
          <Stat.ValueText fontSize="2xl">{formatCurrency(metrics.totalCapital)}</Stat.ValueText>
          <Stat.HelpText>{metrics.profileCount} cuentas activas</Stat.HelpText>
        </Stat.Root>
      </Card>

      <Card>
        <Stat.Root>
          <Stat.Label>Exposición Total (1 Op/cuenta)</Stat.Label>
          <Stat.ValueText fontSize="2xl" color={metrics.totalRiskExposure > metrics.totalCapital * 0.05 ? "red.400" : "blue.400"}>
            {formatCurrency(metrics.totalRiskExposure)}
          </Stat.ValueText>
          <Stat.HelpText>
            ~{metrics.totalCapital > 0 ? ((metrics.totalRiskExposure / metrics.totalCapital) * 100).toFixed(2) : 0}% del capital
          </Stat.HelpText>
        </Stat.Root>
      </Card>

      <Card>
        <Stat.Root>
          <Stat.Label>Riesgo Promedio / Trade</Stat.Label>
          <Stat.ValueText fontSize="2xl">{metrics.avgRiskPct.toFixed(2)}%</Stat.ValueText>
          <Stat.HelpText display="flex" alignItems="center" gap={1}>
            <Icon as={metrics.avgRiskPct > 2 ? FiArrowUp : FiArrowDown} color={metrics.avgRiskPct > 2 ? 'red.400' : 'green.400'} />
            {metrics.avgRiskPct > 2 ? 'Alto Riesgo' : 'Moderado'}
          </Stat.HelpText>
        </Stat.Root>
      </Card>

      <Card>
        <Stat.Root>
          <Stat.Label>Límite Pérdida Diaria (Fondeo)</Stat.Label>
          <Stat.ValueText fontSize="2xl">{formatCurrency(metrics.totalDailyDD)}</Stat.ValueText>
          <Stat.HelpText>Colchón de seguridad diario</Stat.HelpText>
        </Stat.Root>
      </Card>
    </SimpleGrid>
  )
}
