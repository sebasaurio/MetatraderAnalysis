import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const initialFilters = { start: '', end: '', symbol: '', comment: '', operationType: 'all' }

export const useStore = create(persist((set) => ({
  trades: [],
  headers: [],
  rawByTicket: {},
  filters: initialFilters,
  selectedStrategies: [],
  error: '',

  setTrades: (trades) => set({ trades }),
  setHeaders: (headers) => set({ headers }),
  setRawByTicket: (rawByTicket) => set({ rawByTicket }),
  setFilters: (filters) => set({ filters }),
  setSelectedStrategies: (selectedStrategies) => set({ selectedStrategies }),
  setError: (error) => set({ error }),
  resetSelections: () => set({ selectedStrategies: [] }),
  resetAll: () => set({ trades: [], headers: [], rawByTicket: {}, filters: initialFilters, selectedStrategies: [], error: '' }),
}), {
  name: 'metatrader-analyzer-store',
  partialize: (state) => ({ filters: state.filters, selectedStrategies: state.selectedStrategies })
}))