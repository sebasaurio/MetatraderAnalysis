'use client'

import React, { useState } from 'react'
import { Box, Button, Flex, Heading, Tabs, useDisclosure } from '@chakra-ui/react'
import RiskSummaryCards from './RiskSummaryCards'
import RiskAlerts from './RiskAlerts'
import RiskFilterBar from './RiskFilterBar'
import RiskProfileList from './RiskProfileList'
import RiskSimulator from './RiskSimulator'
import PersonalRiskForm from '../../pages/risk/PersonalRiskForm'
import FundedAccountForm from '../../pages/risk/FundedAccountForm'
import { FiPlus, FiGrid, FiUser, FiBriefcase } from 'react-icons/fi'
import { useRiskStore } from '../../store/useRiskStore'

export default function RiskDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [sortBy, setSortBy] = useState('updated')
  
  const { isOpen: isSimOpen, onOpen: onSimOpen, onClose: onSimClose } = useDisclosure()
  
  const [editingProfileId, setEditingProfileId] = useState(null)
  const [editingType, setEditingType] = useState('personal') // 'personal' or 'funded'
  const [simProfile, setSimProfile] = useState(null)

  const { selectPersonalProfile, selectFundedProfile } = useRiskStore()

  const handleEdit = (id, type) => {
    setEditingProfileId(id)
    setEditingType(type)
    
    // Select in store so the Form component picks it up
    if (type === 'personal') {
        selectPersonalProfile(id || '') 
        setActiveTab('personal')
    } else {
        selectFundedProfile(id || '')
        setActiveTab('funded')
    }
  }

  const handleCreateNew = (type) => {
      setEditingProfileId(null)
      setEditingType(type)
      if (type === 'personal') {
          selectPersonalProfile('')
          setActiveTab('personal')
      } else {
          selectFundedProfile('')
          setActiveTab('funded')
      }
  }

  const handleBackToDashboard = () => {
      setActiveTab('dashboard')
      setEditingProfileId(null)
      selectPersonalProfile('')
      selectFundedProfile('')
  }

  const handleSimulate = (profile) => {
      setSimProfile(profile)
      onSimOpen()
  }

  return (
    <Box p={6}>
      <Flex justify="space-between" align="center" mb={6} direction={{ base: 'column', sm: 'row' }} gap={4}>
        <Heading size="lg" color="white">Gestión de Riesgo Integral</Heading>
      </Flex>

      <Tabs.Root value={activeTab} onValueChange={(e) => setActiveTab(e.value)} variant="line" colorPalette="blue">
        <Tabs.List mb={6}>
            <Tabs.Trigger value="dashboard">
                <Box as="span" mr={2}><FiGrid /></Box>
                Dashboard
            </Tabs.Trigger>
            <Tabs.Trigger value="personal">
                <Box as="span" mr={2}><FiUser /></Box>
                Perfil Personal
            </Tabs.Trigger>
            <Tabs.Trigger value="funded">
                <Box as="span" mr={2}><FiBriefcase /></Box>
                Perfil Fondeo
            </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="dashboard">
            <Flex justify="flex-end" gap={2} mb={4}>
                <Button colorScheme="blue" onClick={() => handleCreateNew('personal')}>
                    <Box as="span" mr={2}><FiPlus /></Box>
                    Nuevo Personal
                </Button>
                <Button colorScheme="purple" onClick={() => handleCreateNew('funded')}>
                    <Box as="span" mr={2}><FiPlus /></Box>
                    Nuevo Fondeo
                </Button>
            </Flex>

            <RiskSummaryCards />
            
            <RiskAlerts />

            <RiskFilterBar 
                searchTerm={searchTerm} 
                onSearchChange={setSearchTerm}
                filterType={filterType}
                onFilterTypeChange={setFilterType}
                sortBy={sortBy}
                onSortChange={setSortBy}
            />

            <RiskProfileList 
                searchTerm={searchTerm}
                filterType={filterType}
                sortBy={sortBy}
                onEdit={handleEdit}
                onSimulate={handleSimulate}
            />
        </Tabs.Content>

        <Tabs.Content value="personal">
            <Button size="sm" variant="ghost" mb={4} onClick={handleBackToDashboard}>← Volver al Dashboard</Button>
            <PersonalRiskForm onClose={handleBackToDashboard} />
        </Tabs.Content>

        <Tabs.Content value="funded">
            <Button size="sm" variant="ghost" mb={4} onClick={handleBackToDashboard}>← Volver al Dashboard</Button>
            <FundedAccountForm onClose={handleBackToDashboard} />
        </Tabs.Content>
      </Tabs.Root>

      {/* Simulator Drawer */}
      <RiskSimulator isOpen={isSimOpen} onClose={onSimClose} profile={simProfile} />

    </Box>
  )
}
