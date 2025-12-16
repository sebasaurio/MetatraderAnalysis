import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const usePrefsStore = create(persist((set) => ({
  sortBySeverity: true,
  groupByStatus: true,
  compactMode: false,
  severityTabs: ['all'],
  tradesTableVisibleHeaders: [],

  setSortBySeverity: (v) => set({ sortBySeverity: v }),
  setGroupByStatus: (v) => set({ groupByStatus: v }),
  setCompactMode: (v) => set({ compactMode: v }),
  setSeverityTabs: (tabs) => set({ severityTabs: tabs }),
  setTradesTableVisibleHeaders: (list) => set({ tradesTableVisibleHeaders: list }),
}), {
  name: 'metatrader-analyzer-kpi-prefs',
}))