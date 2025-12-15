import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const usePrefsStore = create(persist((set) => ({
  sortBySeverity: true,
  groupByStatus: true,
  compactMode: false,
  severityTab: 'all',
  tradesTableVisibleHeaders: [],
  scoreWeights: { pf: 0.35, wr: 0.25, recovery: 0.2, expectancy: 0.1, stability: 0.1 },
  scoreWeightPresets: [
    { name: 'Balanced', weights: { pf: 0.35, wr: 0.25, recovery: 0.2, expectancy: 0.1, stability: 0.1 } },
    { name: 'Risk-averse', weights: { pf: 0.25, wr: 0.25, recovery: 0.25, expectancy: 0.05, stability: 0.2 } },
    { name: 'Return-focused', weights: { pf: 0.4, wr: 0.2, recovery: 0.15, expectancy: 0.2, stability: 0.05 } },
  ],
  gatingMinFilters: { minTrades: 0, minProfitFactor: 0, maxDrawdownMultiple: 0 },
  normalizeWeights: false,

  setSortBySeverity: (v) => set({ sortBySeverity: v }),
  setGroupByStatus: (v) => set({ groupByStatus: v }),
  setCompactMode: (v) => set({ compactMode: v }),
  setSeverityTab: (tab) => set({ severityTab: tab }),
  setTradesTableVisibleHeaders: (list) => set({ tradesTableVisibleHeaders: list }),
  setScoreWeights: (w) => set({ scoreWeights: w }),
  addScoreWeightPreset: (name, w) => set((state) => ({ scoreWeightPresets: [...state.scoreWeightPresets.filter(p => p.name !== name), { name, weights: w }] })),
  removeScoreWeightPreset: (name) => set((state) => ({ scoreWeightPresets: state.scoreWeightPresets.filter(p => p.name !== name) })),
  setGatingMinFilters: (f) => set({ gatingMinFilters: f }),
  setNormalizeWeights: (v) => set({ normalizeWeights: v }),
}), {
  name: 'metatrader-analyzer-kpi-prefs',
}))
