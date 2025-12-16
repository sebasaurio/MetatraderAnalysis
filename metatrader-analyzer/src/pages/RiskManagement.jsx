import React from 'react'
import Tabs from '../components/ui/Tabs'
import PersonalRiskForm from './risk/PersonalRiskForm'
import FundedAccountForm from './risk/FundedAccountForm'
import { Box, Heading } from '@chakra-ui/react'

export default function RiskManagement() {
  const tabs = [
    { id: 'personal', label: 'Personal', node: <PersonalRiskForm /> },
    { id: 'funded', label: 'Fondeo', node: <FundedAccountForm /> },
  ]

  return (
    <Box p={6}>
      <Heading size="lg" color="white" mb={6}>Gestión de Riesgo</Heading>
      <Tabs tabs={tabs} initial="personal" />
    </Box>
  )
}