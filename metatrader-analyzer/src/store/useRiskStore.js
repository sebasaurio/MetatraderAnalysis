import { create } from 'zustand'
import { persist } from 'zustand/middleware'

function genId(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36)}`
}

export const useRiskStore = create(persist((set, get) => ({
  personalProfiles: [],
  fundedProfiles: [],
  selectedPersonalId: '',
  selectedFundedId: '',

  addPersonalProfile: (profile) => {
    const id = genId('pr')
    const newProfile = { ...profile, id }
    set({ personalProfiles: [...get().personalProfiles, newProfile], selectedPersonalId: id })
    return id
  },
  updatePersonalProfile: (id, patch) => {
    set({ personalProfiles: get().personalProfiles.map(p => p.id === id ? { ...p, ...patch } : p) })
  },
  deletePersonalProfile: (id) => {
    const next = get().personalProfiles.filter(p => p.id !== id)
    const selectedPersonalId = get().selectedPersonalId === id ? '' : get().selectedPersonalId
    set({ personalProfiles: next, selectedPersonalId })
  },
  selectPersonalProfile: (id) => set({ selectedPersonalId: id }),

  addFundedProfile: (profile) => {
    const id = genId('fd')
    const newProfile = { ...profile, id }
    set({ fundedProfiles: [...get().fundedProfiles, newProfile], selectedFundedId: id })
    return id
  },
  updateFundedProfile: (id, patch) => {
    set({ fundedProfiles: get().fundedProfiles.map(p => p.id === id ? { ...p, ...patch } : p) })
  },
  deleteFundedProfile: (id) => {
    const next = get().fundedProfiles.filter(p => p.id !== id)
    const selectedFundedId = get().selectedFundedId === id ? '' : get().selectedFundedId
    set({ fundedProfiles: next, selectedFundedId })
  },
  selectFundedProfile: (id) => set({ selectedFundedId: id }),
}), {
  name: 'metatrader-risk-store',
  partialize: (state) => ({
    personalProfiles: state.personalProfiles,
    fundedProfiles: state.fundedProfiles,
    selectedPersonalId: state.selectedPersonalId,
    selectedFundedId: state.selectedFundedId,
  })
}))