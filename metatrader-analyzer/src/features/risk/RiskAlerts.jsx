import React, { useState } from 'react'
import { Box, Stack, IconButton, Flex, Icon } from '@chakra-ui/react'
import { AlertRoot, AlertIndicator, AlertTitle, AlertDescription } from '@chakra-ui/react'
import { FiX, FiAlertTriangle, FiAlertCircle, FiInfo } from 'react-icons/fi'
import { useRiskStore } from '../../store/useRiskStore'

export default function RiskAlerts({ onAlertClick }) {
  const { personalProfiles, fundedProfiles } = useRiskStore()
  const [visible, setVisible] = useState(true)

  const warnings = []

  personalProfiles.forEach(p => {
    if ((Number(p.riskPct)||0) > 2) {
      warnings.push({
        id: p.id,
        profileId: p.id,
        type: 'personal',
        title: `Riesgo Alto: ${p.name}`,
        desc: `El riesgo por operación es del ${p.riskPct}%, superior al 2% recomendado.`,
        severity: 'critical'
      })
    } else if ((Number(p.riskPct)||0) > 1) {
      warnings.push({
        id: `${p.id}-warn`,
        profileId: p.id,
        type: 'personal',
        title: `Riesgo Elevado: ${p.name}`,
        desc: `El riesgo por operación es del ${p.riskPct}%, superior al 1%.`,
        severity: 'warning'
      })
    }
  })

  fundedProfiles.forEach(p => {
    const riskPct = Number(p.riskPct)||0
    const dailyLimit = Number(p.dailyLossPct)||5
    const trades = Number(p.tradesPerDay)||1

    if (riskPct > (dailyLimit/trades)) {
      warnings.push({
        id: `${p.id}-funded`,
        profileId: p.id,
        type: 'funded',
        title: `Configuración Peligrosa: ${p.name}`,
        desc: `El riesgo (${riskPct}%) podría violar el límite diario (${dailyLimit}%) en ${trades} operaciones consecutivas.`,
        severity: 'critical'
      })
    }
  })

  if (warnings.length === 0) return null
  if (!visible) return null

  const severityConfig = {
    critical: { icon: FiAlertTriangle, color: 'red.400', bg: 'red.900' },
    warning: { icon: FiAlertCircle, color: 'orange.400', bg: 'orange.900' },
    info: { icon: FiInfo, color: 'blue.400', bg: 'blue.900' }
  }

  return (
    <Stack spacing={3}>
      {warnings.map((w, i) => {
        const cfg = severityConfig[w.severity] || severityConfig.info
        return (
        <AlertRoot
          key={`${w.id}-${i}`}
          status={w.severity === 'critical' ? 'error' : 'warning'}
          borderRadius="lg"
          bg="gray.900"
          borderLeft="4px solid"
          borderLeftColor={cfg.color}
          p={4}
          cursor="pointer"
          transition="all 0.2s"
          _hover={{ bg: 'whiteAlpha.100', borderLeftColor: cfg.color, transform: 'translateX(2px)' }}
          onClick={() => onAlertClick && onAlertClick(w.profileId, w.type)}
        >
          <Flex align="center" gap={3} flex={1}>
            <Box p={2} bg={cfg.bg} borderRadius="lg">
              <Icon as={cfg.icon} boxSize={4} color={cfg.color} />
            </Box>
            <Box flex="1">
              <AlertTitle fontSize="sm" fontWeight="bold" color="white">{w.title}</AlertTitle>
              <AlertDescription display="block" fontSize="xs" color="gray.400" mt={1}>
                {w.desc}
              </AlertDescription>
            </Box>
          </Flex>
          <IconButton
            size="xs"
            variant="ghost"
            color="whiteAlpha.600"
            _hover={{ bg: 'whiteAlpha.200', color: 'white' }}
            onClick={(e) => {
              e.stopPropagation()
              setVisible(false)
            }}
            aria-label="Cerrar"
          >
            <FiX />
          </IconButton>
        </AlertRoot>
      )
      })}
    </Stack>
  )
}
