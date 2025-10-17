import { useMemo } from 'react'
import Card from './ui/Card'
import { formatCurrency, formatPercent, formatFloat } from '../shared/config/format'

export default function MetricsSummary({ trades }) {
  const { totalNet, winRate, profitFactor, expectancy } = useMemo(() => {
    const total = trades.length
    const wins = trades.filter(t => (t.netProfit || 0) > 0)
    const losses = trades.filter(t => (t.netProfit || 0) < 0)
    const sumWins = wins.reduce((a, b) => a + (b.netProfit || 0), 0)
    const sumLosses = losses.reduce((a, b) => a + (b.netProfit || 0), 0)
    const totalNet = trades.reduce((a, b) => a + (b.netProfit || 0), 0)
    const winRate = total ? wins.length / total : 0
    const profitFactor = losses.length ? sumWins / Math.abs(sumLosses) : Infinity
    const expectancy = total ? totalNet / total : 0
    return { totalNet, winRate, profitFactor, expectancy }
  }, [trades])

  const items = [
    { label: 'Total Net Profit', value: totalNet, render: () => formatCurrency(totalNet) },
    { label: 'Win Rate', value: winRate, render: () => formatPercent(winRate) },
    { label: 'Profit Factor', value: profitFactor, render: () => formatFloat(profitFactor) },
    { label: 'Expectancy', value: expectancy, render: () => formatCurrency(expectancy) },
  ]

  return (
    <div className="cards">
      {items.map((it) => (
        <Card key={it.label}>
          <div className="metric">
            <div className="metric-label">{it.label}</div>
            <div className={`metric-value ${((it.label==='Total Net Profit' || it.label==='Expectancy') ? (it.value>=0 ? 'pos':'neg') : '')}`}>{it.render()}</div>
          </div>
        </Card>
      ))}
    </div>
  )
}