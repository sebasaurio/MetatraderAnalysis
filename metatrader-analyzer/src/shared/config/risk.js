export const INSTRUMENTS = [
  { symbol: 'EURUSD', pipValuePerLot: 10 },
  { symbol: 'GBPUSD', pipValuePerLot: 10 },
  { symbol: 'AUDUSD', pipValuePerLot: 10 },
  { symbol: 'NZDUSD', pipValuePerLot: 10 },
  { symbol: 'USDCHF', pipValuePerLot: 10 },
  { symbol: 'USDCAD', pipValuePerLot: 10 },
  { symbol: 'USDJPY', pipValuePerLot: 9.1 }, // aproximado
]

export function getPipValuePerLot(symbol) {
  const found = INSTRUMENTS.find(i => i.symbol === symbol)
  return found ? found.pipValuePerLot : 10
}

export const FUNDED_PRESETS = [
  { id: 'preset-ftmo', name: 'FTMO estándar', dailyLossPct: 5, totalDdPct: 10, trailing: false },
  { id: 'preset-mff', name: 'My Funded (ejemplo)', dailyLossPct: 5, totalDdPct: 10, trailing: true },
  { id: 'preset-tft', name: 'The Funded Trader (ejemplo)', dailyLossPct: 5, totalDdPct: 10, trailing: false },
]