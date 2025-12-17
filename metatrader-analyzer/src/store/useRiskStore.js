import { create } from 'zustand'
import { persist } from 'zustand/middleware'

function genId(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36)}`
}

function calculateRiskLevel(profile) {
  const riskPct = Number(profile.riskPct) || 0
  if (riskPct > 2) return 'critical'
  if (riskPct > 1) return 'high'
  if (riskPct >= 0.5) return 'medium'
  return 'low'
}

export const useRiskStore = create(persist((set, get) => ({
  personalProfiles: [],
  fundedProfiles: [],
  selectedPersonalId: '',
  selectedFundedId: '',

  // --- Personal Profiles ---
  addPersonalProfile: (profile) => {
    const id = genId('pr')
    const now = new Date().toISOString()
    const newProfile = { 
      ...profile, 
      id,
      createdAt: now,
      updatedAt: now,
      history: [],
      tags: [],
      riskLevel: calculateRiskLevel(profile)
    }
    set({ personalProfiles: [...get().personalProfiles, newProfile], selectedPersonalId: id })
    return id
  },

  updatePersonalProfile: (id, patch) => {
    set(state => {
      const profiles = state.personalProfiles.map(p => {
        if (p.id !== id) return p
        
        const historyEntry = {
          timestamp: new Date().toISOString(),
          changes: patch,
          // Store a snapshot of the previous state without history to avoid recursion
          previousState: { ...p, history: undefined }
        }

        const updated = { ...p, ...patch, updatedAt: new Date().toISOString() }
        updated.riskLevel = calculateRiskLevel(updated)
        updated.history = [historyEntry, ...(p.history || [])].slice(0, 10)
        
        return updated
      })
      return { personalProfiles: profiles }
    })
  },

  deletePersonalProfile: (id) => {
    const next = get().personalProfiles.filter(p => p.id !== id)
    const selectedPersonalId = get().selectedPersonalId === id ? '' : get().selectedPersonalId
    set({ personalProfiles: next, selectedPersonalId })
  },

  selectPersonalProfile: (id) => set({ selectedPersonalId: id }),

  // --- Funded Profiles ---
  addFundedProfile: (profile) => {
    const id = genId('fd')
    const now = new Date().toISOString()
    const newProfile = { 
      ...profile, 
      id,
      createdAt: now,
      updatedAt: now,
      history: [],
      tags: [],
      riskLevel: calculateRiskLevel(profile)
    }
    set({ fundedProfiles: [...get().fundedProfiles, newProfile], selectedFundedId: id })
    return id
  },

  updateFundedProfile: (id, patch) => {
    set(state => {
      const profiles = state.fundedProfiles.map(p => {
        if (p.id !== id) return p

        const historyEntry = {
          timestamp: new Date().toISOString(),
          changes: patch,
          previousState: { ...p, history: undefined }
        }

        const updated = { ...p, ...patch, updatedAt: new Date().toISOString() }
        updated.riskLevel = calculateRiskLevel(updated)
        updated.history = [historyEntry, ...(p.history || [])].slice(0, 10)

        return updated
      })
      return { fundedProfiles: profiles }
    })
  },

  deleteFundedProfile: (id) => {
    const next = get().fundedProfiles.filter(p => p.id !== id)
    const selectedFundedId = get().selectedFundedId === id ? '' : get().selectedFundedId
    set({ fundedProfiles: next, selectedFundedId })
  },

  selectFundedProfile: (id) => set({ selectedFundedId: id }),

  // --- Actions ---
  duplicateProfile: (id, type = 'personal') => {
    const state = get()
    const list = type === 'personal' ? state.personalProfiles : state.fundedProfiles
    const profile = list.find(p => p.id === id)
    if (!profile) return

    // eslint-disable-next-line no-unused-vars
    const { id: _, history, ...rest } = profile
    const newProfile = {
      ...rest,
      name: `${profile.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [],
    }

    if (type === 'personal') state.addPersonalProfile(newProfile)
    else state.addFundedProfile(newProfile)
  }

}), {
  name: 'metatrader-risk-store',
  partialize: (state) => ({
    personalProfiles: state.personalProfiles,
    fundedProfiles: state.fundedProfiles,
    selectedPersonalId: state.selectedPersonalId,
    selectedFundedId: state.selectedFundedId,
  })
}))
