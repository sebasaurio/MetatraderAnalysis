import { computeStats } from '../features/strategy/selectors'
import Card from './ui/Card'
import { formatCurrency, formatPercent, formatFloat } from '../shared/config/format'

export default function MetricsSummary({ trades }) {
  const stats = computeStats(trades)
  const totalNet = trades.reduce((acc, t) => acc + (t.netProfit || 0), 0)

  const items = [
    { label: 'Total Net Profit', value: totalNet, render: () => formatCurrency(totalNet) },
    { label: 'Win Rate', value: stats.winRate, render: () => formatPercent(stats.winRate) },
    { label: 'Profit Factor', value: stats.profitFactor, render: () => formatFloat(stats.profitFactor) },
    { label: 'Expectancy', value: stats.expectancy, render: () => formatCurrency(stats.expectancy) },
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