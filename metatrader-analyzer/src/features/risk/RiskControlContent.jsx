'use client'

import React, { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Box, Button, Flex, Heading, Tabs, Badge, Icon, Text } from '@chakra-ui/react'
import PortfolioRiskOverview from './PortfolioRiskOverview'
import RiskSummaryCards from './RiskSummaryCards'
import RiskAlerts from './RiskAlerts'
import RiskFilterBar from './RiskFilterBar'
import RiskProfileList from './RiskProfileList'
import RiskSimulator from './RiskSimulator'
import PersonalRiskForm from '../../pages/risk/PersonalRiskForm'
import FundedAccountForm from '../../pages/risk/FundedAccountForm'
import { FiPlus, FiGrid, FiUser, FiBriefcase, FiAlertTriangle, FiCheckCircle } from 'react-icons/fi'
import { useRiskStore } from '../../store/useRiskStore'

export default function RiskControlContent() {
  const [searchParams] = useSearchParams()
  const tabFromUrl = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState('dashboard')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [sortBy, setSortBy] = useState('updated')
  const [viewMode, setViewMode] = useState('cards')
  const [highlightProfileId, setHighlightProfileId] = useState(null)

  const [editingProfileId, setEditingProfileId] = useState(null)
  const [editingType, setEditingType] = useState('personal')
  const [simProfile, setSimProfile] = useState(null)

  const { selectPersonalProfile, selectFundedProfile, personalProfiles, fundedProfiles } = useRiskStore()

  useEffect(() => {
    if (tabFromUrl === 'personal' || tabFromUrl === 'funded') {
      setActiveTab(tabFromUrl)
    }
  }, [tabFromUrl])

  // Risk Health Calculation
  const riskHealth = useMemo(() => {
    const all = [...(personalProfiles||[]), ...(fundedProfiles||[])]
    if (all.length === 0) return { score: 100, level: 'healthy', color: 'green', label: 'Sin datos' }
    const criticalCount = all.filter(p => p.riskLevel === 'critical' || Number(p.riskPct) > 2).length
    const highCount = all.filter(p => p.riskLevel === 'high' || Number(p.riskPct) > 1).length
    const score = Math.max(0, 100 - (criticalCount * 20) - (highCount * 10))
    if (criticalCount > 0) return { score, level: 'critical', color: 'red', label: `${criticalCount} crítico${criticalCount > 1 ? 's' : ''}` }
    if (highCount > 0) return { score, level: 'warning', color: 'orange', label: `${highCount} alto${highCount > 1 ? 's' : ''}` }
    return { score, level: 'healthy', color: 'green', label: 'Estable' }
  }, [personalProfiles, fundedProfiles])

  const handleEdit = (id, type) => {
    setEditingProfileId(id)
    setEditingType(type)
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
  }

  const handleAlertClick = (profileId, type) => {
    setHighlightProfileId(profileId)
    setFilterType('all')
    setSearchTerm('')
  }

  return (
    <Box p={6}>
      {/* Header */}
      <Flex justify="space-between" align="center" mb={6} direction={{ base: 'column', sm: 'row' }} gap={4}>
        <Flex align="center" gap={3}>
          <Heading size="lg" color="white">Risk Control</Heading>
          <Badge colorPalette={riskHealth.color} variant="subtle" borderRadius="full" px={3} py={1} display="flex" alignItems="center" gap={1}>
            <Icon as={riskHealth.level === 'critical' ? FiAlertTriangle : riskHealth.level === 'warning' ? FiAlertTriangle : FiCheckCircle} boxSize={3} />
            <Text fontSize="sm">{riskHealth.label}</Text>
          </Badge>
        </Flex>
        <Flex gap={2}>
            <Button colorScheme="blue" onClick={() => handleCreateNew('personal')} size="sm">
                <Box as="span" mr={2}><FiUser /></Box>
                Nuevo Personal
            </Button>
            <Button colorScheme="purple" onClick={() => handleCreateNew('funded')} size="sm">
                <Box as="span" mr={2}><FiBriefcase /></Box>
                Nuevo Fondeo
            </Button>
        </Flex>
      </Flex>

      <Tabs.Root value={activeTab} onValueChange={(e) => setActiveTab(e.value)} variant="line" colorPalette="blue">
        <Tabs.List mb={6} bg="blackAlpha.400" borderRadius="lg" p={1}>
            <Tabs.Trigger value="dashboard" px={4} py={2} borderRadius="md" _selected={{ bg: 'blue.600', color: 'white' }}>
                <Box as="span" mr={2}><FiGrid /></Box>
                Dashboard
            </Tabs.Trigger>
            <Tabs.Trigger value="personal" px={4} py={2} borderRadius="md" _selected={{ bg: 'blue.600', color: 'white' }}>
                <Box as="span" mr={2}><FiUser /></Box>
                Perfil Personal
            </Tabs.Trigger>
            <Tabs.Trigger value="funded" px={4} py={2} borderRadius="md" _selected={{ bg: 'purple.600', color: 'white' }}>
                <Box as="span" mr={2}><FiBriefcase /></Box>
                Perfil Fondeo
            </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="dashboard">
            <Box mb={6}><PortfolioRiskOverview /></Box>

            <Box mb={6}><RiskSummaryCards /></Box>

            <Box mb={6}><RiskAlerts onAlertClick={handleAlertClick} /></Box>

            <Box mb={6}><RiskFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                filterType={filterType}
                onFilterTypeChange={setFilterType}
                sortBy={sortBy}
                onSortChange={setSortBy}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
            /></Box>

            <RiskProfileList
                searchTerm={searchTerm}
                filterType={filterType}
                sortBy={sortBy}
                viewMode={viewMode}
                onEdit={handleEdit}
                onSimulate={handleSimulate}
                highlightProfileId={highlightProfileId}
            />
        </Tabs.Content>

        <Tabs.Content value="personal">
            <Box mb={4}><Button size="sm" variant="ghost" onClick={handleBackToDashboard}>← Volver al Dashboard</Button></Box>
            <PersonalRiskForm onClose={handleBackToDashboard} />
        </Tabs.Content>

        <Tabs.Content value="funded">
            <Box mb={4}><Button size="sm" variant="ghost" onClick={handleBackToDashboard}>← Volver al Dashboard</Button></Box>
            <FundedAccountForm onClose={handleBackToDashboard} />
        </Tabs.Content>
      </Tabs.Root>

      {/* Simulator Drawer */}
      <RiskSimulator isOpen={!!simProfile} onClose={() => setSimProfile(null)} profile={simProfile} />

    </Box>
  )
}
