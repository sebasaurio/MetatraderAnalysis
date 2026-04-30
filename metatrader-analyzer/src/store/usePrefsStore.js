import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const usePrefsStore = create(persist((set) => ({
  sortBySeverity: true,
  groupByStatus: true,
  compactMode: true,
  severityTabs: ['all'],
  tradesTableVisibleHeaders: [],
  filterPresets: [],

  setSortBySeverity: (v) => set({ sortBySeverity: v }),
  setGroupByStatus: (v) => set({ groupByStatus: v }),
  setCompactMode: (v) => set({ compactMode: v }),
  setSeverityTabs: (tabs) => set({ severityTabs: tabs }),
  setTradesTableVisibleHeaders: (list) => set({ tradesTableVisibleHeaders: list }),
  setFilterPresets: (presets) => set({ filterPresets: presets }),
  addFilterPreset: (preset) => set((state) => {
    const exists = state.filterPresets.find(p => p.name === preset.name)
    if (exists) {
      return { filterPresets: state.filterPresets.map(p => p.name === preset.name ? preset : p) }
    }
    return { filterPresets: [...state.filterPresets, preset] }
  }),
  removeFilterPreset: (name) => set((state) => ({
    filterPresets: state.filterPresets.filter(p => p.name !== name)
  })),
}), {
  name: 'metatrader-analyzer-kpi-prefs',
}))