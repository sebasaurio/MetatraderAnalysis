import { computeStats } from '../features/strategy/selectors'
import Card from './ui/Card'

export default function MetricsSummary({ trades }) {
  const stats = computeStats(trades)
  const totalNet = trades.reduce((acc, t) => acc + (t.netProfit || 0), 0)

  const items = [
    { label: 'Total Net Profit', value: totalNet, format: 'currency' },
    { label: 'Win Rate', value: stats.winRate, format: 'percent' },
    { label: 'Profit Factor', value: stats.profitFactor, format: 'float' },
    { label: 'Expectancy', value: stats.expectancy, format: 'currency' },
  ]

  const formatValue = (val, fmt) => {
    if (fmt === 'currency') return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(val || 0)
    if (fmt === 'percent') return `${((val || 0) * 100).toFixed(1)}%`
    if (fmt === 'float') return (val || 0).toFixed(2)
    return String(val ?? '')
  }

  return (
    <div className="cards">
      {items.map((it) => (
        <Card key={it.label}>
          <div className="metric">
            <div className="metric-label">{it.label}</div>
            <div className={`metric-value ${((it.format==='currency'?it.value:0)>=0)?'pos':'neg'}`}>{formatValue(it.value, it.format)}</div>
          </div>
        </Card>
      ))}
    </div>
  )
}