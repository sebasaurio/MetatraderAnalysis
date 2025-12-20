import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const initialFilters = { 
  start: '', 
  end: '', 
  symbol: '', 
  comment: '', 
  operationType: 'all',
  daysOfWeek: [], // [0,1,2,3,4,5,6] (0=Sun)
  hoursOfDay: [], // [0..23]
  minDuration: '', // Minutes
  maxDuration: ''  // Minutes
}

export const useStore = create(persist((set) => ({
  trades: [],
  headers: [],
  rawByTicket: {},
  filters: initialFilters,
  selectedStrategies: [],
  strategyWeights: {}, // map strategy -> multiplier
  error: '',

  setTrades: (trades) => set({ trades }),
  setHeaders: (headers) => set({ headers }),
  setRawByTicket: (rawByTicket) => set({ rawByTicket }),
  setFilters: (filters) => set({ filters }),
  setSelectedStrategies: (selectedStrategies) => set({ selectedStrategies }),
  setStrategyWeight: (strategy, weight) => set((state) => ({ strategyWeights: { ...state.strategyWeights, [strategy]: weight } })),
  setError: (error) => set({ error }),
  resetSelections: () => set({ selectedStrategies: [] }),
  resetAll: () => set({ trades: [], headers: [], rawByTicket: {}, filters: initialFilters, selectedStrategies: [], strategyWeights: {}, error: '' }),
}), {
  name: 'metatrader-analyzer-store',
  partialize: (state) => ({ 
    trades: state.trades,
    headers: state.headers,
    rawByTicket: state.rawByTicket,
    filters: state.filters, 
    selectedStrategies: state.selectedStrategies, 
    strategyWeights: state.strategyWeights 
  })
}))