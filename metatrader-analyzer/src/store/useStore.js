import { create } from 'zustand'

const initialFilters = { start: '', end: '', symbol: '', strategy: '', comment: '' }

export const useStore = create((set) => ({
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
}))