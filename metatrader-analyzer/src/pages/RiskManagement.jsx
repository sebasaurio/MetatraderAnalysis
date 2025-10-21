import React from 'react'
import Tabs from '../components/ui/Tabs'
import PersonalRiskForm from './risk/PersonalRiskForm'
import FundedAccountForm from './risk/FundedAccountForm'

export default function RiskManagement() {
  const tabs = [
    { id: 'personal', label: 'Personal', node: <PersonalRiskForm /> },
    { id: 'funded', label: 'Fondeo', node: <FundedAccountForm /> },
  ]

  return (
    <>
      <header className="header">
        <h1>Gestión de Riesgo</h1>
      </header>
      <Tabs tabs={tabs} initial="personal" />
    </>
  )
}