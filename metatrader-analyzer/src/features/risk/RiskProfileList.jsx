import React, { useMemo } from 'react'
import { SimpleGrid, Text, Center, Button, Box } from '@chakra-ui/react'
import RiskProfileCard from './RiskProfileCard'
import RiskProfileTable from './RiskProfileTable'
import { useRiskStore } from '../../store/useRiskStore'
import { FiPlus } from 'react-icons/fi'

export default function RiskProfileList({ searchTerm, filterType, sortBy, viewMode, onEdit, onSimulate, highlightProfileId }) {
  const { personalProfiles, fundedProfiles, deletePersonalProfile, deleteFundedProfile, duplicateProfile } = useRiskStore()

  const filteredProfiles = useMemo(() => {
    let all = [
      ...personalProfiles.map(p => ({ ...p, type: 'personal' })),
      ...fundedProfiles.map(p => ({ ...p, type: 'funded' }))
    ]

    // Filter Type
    if (filterType === 'personal') all = all.filter(p => p.type === 'personal')
    if (filterType === 'funded') all = all.filter(p => p.type === 'funded')
    if (filterType === 'high_risk') all = all.filter(p => Number(p.riskPct) > 2)
    if (filterType === 'critical') all = all.filter(p => p.riskLevel === 'critical')

    // Search
    if (searchTerm) {
      const lower = searchTerm.toLowerCase()
      all = all.filter(p => 
        (p.name && p.name.toLowerCase().includes(lower)) || 
        (p.instrument && p.instrument.toLowerCase().includes(lower))
      )
    }

    // Sort
    all.sort((a, b) => {
        if (sortBy === 'balance_desc') return (Number(b.balance)||0) - (Number(a.balance)||0)
        if (sortBy === 'risk_desc') return (Number(b.riskPct)||0) - (Number(a.riskPct)||0)
        if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '')
        // default updated
        const dateA = a.updatedAt ? new Date(a.updatedAt) : new Date(0)
        const dateB = b.updatedAt ? new Date(b.updatedAt) : new Date(0)
        return dateB - dateA
    })

    return all
  }, [personalProfiles, fundedProfiles, searchTerm, filterType, sortBy])

  const handleDelete = (id, type) => {
    // eslint-disable-next-line no-restricted-globals
    if (confirm('¿Estás seguro de eliminar este perfil de riesgo?')) {
        if (type === 'personal') deletePersonalProfile(id)
        else deleteFundedProfile(id)
    }
  }

  const handleDuplicate = (id, type) => {
      duplicateProfile(id, type)
  }

  if (filteredProfiles.length === 0) {
    return (
        <Center p={10} flexDirection="column" bg="whiteAlpha.50" borderRadius="lg" border="1px dashed" borderColor="whiteAlpha.300">
            <Text color="gray.400" mb={4}>No se encontraron perfiles que coincidan con los filtros.</Text>
            <Button onClick={() => onEdit(null, 'personal')} variant="outline">
                <Box as="span" mr={2}><FiPlus /></Box>
                Crear Nuevo Perfil
            </Button>
        </Center>
    )
  }

  if (viewMode === 'table') {
    return (
      <RiskProfileTable
        profiles={filteredProfiles}
        onEdit={onEdit}
        onDelete={handleDelete}
        onDuplicate={handleDuplicate}
        onSimulate={onSimulate}
        highlightProfileId={highlightProfileId}
      />
    )
  }

  return (
    <SimpleGrid columns={{ base: 1, md: 2, lg: 3, xl: 4 }} spacing={6}>
      {filteredProfiles.map(profile => (
        <RiskProfileCard
          key={profile.id}
          profile={profile}
          type={profile.type}
          onEdit={onEdit}
          onDelete={handleDelete}
          onDuplicate={handleDuplicate}
          onSimulate={onSimulate}
        />
      ))}
    </SimpleGrid>
  )
}
