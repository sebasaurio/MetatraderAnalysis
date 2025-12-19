import React, { useState } from 'react'
import { Alert, Box, Stack, IconButton } from '@chakra-ui/react'
import { FiX } from 'react-icons/fi'
import { useRiskStore } from '../../store/useRiskStore'

export default function RiskAlerts() {
  const { personalProfiles, fundedProfiles } = useRiskStore()
  const [visible, setVisible] = useState(true)

  const warnings = []

  personalProfiles.forEach(p => {
    if ((Number(p.riskPct)||0) > 2) {
      warnings.push({ 
        id: p.id, 
        title: `Riesgo Alto: ${p.name}`, 
        desc: `El riesgo por operación es del ${p.riskPct}%, superior al 2% recomendado.`,
        status: 'warning'
      })
    }
  })

  fundedProfiles.forEach(p => {
    const riskPct = Number(p.riskPct)||0
    const dailyLimit = Number(p.dailyLossPct)||5
    const trades = Number(p.tradesPerDay)||1
    
    if (riskPct > (dailyLimit/trades)) {
       warnings.push({
         id: p.id,
         title: `Configuración Peligrosa: ${p.name}`,
         desc: `El riesgo (${riskPct}%) podría violar el límite diario (${dailyLimit}%) en ${trades} operaciones consecutivas.`,
         status: 'error'
       })
    }
  })

  if (warnings.length === 0) return null

  if (!visible) return null

  return (
    <Stack spacing={3} mb={6}>
        {warnings.map((w, i) => (
            <Alert.Root key={`${w.id}-${i}`} status={w.status} variant="left-accent" borderRadius="md" bg="gray.800" borderLeftColor={w.status === 'error' ? 'red.400' : 'orange.400'}>
            <Alert.Indicator color={w.status === 'error' ? 'red.400' : 'orange.400'} />
            <Box flex="1">
                <Alert.Title fontSize="sm">{w.title}</Alert.Title>
                <Alert.Description display="block" fontSize="xs" color="gray.400">
                {w.desc}
                </Alert.Description>
            </Box>
            <IconButton 
              position="absolute" 
              right="8px" 
              top="8px" 
              size="xs" 
              variant="ghost" 
              color="whiteAlpha.600"
              _hover={{ bg: 'whiteAlpha.200', color: 'white' }}
              onClick={() => setVisible(false)}
            >
              <FiX />
            </IconButton>
            </Alert.Root>
        ))}
    </Stack>
  )
}
