import { BaseEChart } from '../charts/BaseEChart'
import { fmtCurrency, buildDayHistogram } from './utils'

export default function EventWithTooltip({ event }) {
  const breakdown = event?.resource?.breakdown || []
  const items = event?.resource?.items || []
  const pnl = event?.resource?.pnl || 0
  const count = event?.resource?.count || 0
  
  // Calcular Win Rate
  const wins = items.filter(t => (t.netProfit || 0) > 0).length
  const winRate = count > 0 ? (wins / count) * 100 : 0

  const bySymbol = new Map()
  for (const t of items) {
    const k = t.symbol || '—'
    const obj = bySymbol.get(k) || { symbol: k, count: 0, pnl: 0 }
    obj.count += 1
    obj.pnl += Number(t.netProfit || 0)
    bySymbol.set(k, obj)
  }
  const topSymbols = Array.from(bySymbol.values()).sort((a, b) => b.count - a.count).slice(0, 3)
  const histData = buildDayHistogram(items)

  return (
    <div className='event-tooltip' style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.9 }}>{count} ops</span>
        <span style={{ fontSize: '0.7rem', fontWeight: 700, opacity: 0.9 }}>{winRate.toFixed(0)}% WR</span>
      </div>
      <div style={{ fontSize: '0.9rem', fontWeight: 800, lineHeight: 1.2 }}>
        {pnl >= 0 ? '+' : ''}{fmtCurrency(pnl)}
      </div>
      
      <div className='event-tooltip-content'>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Estrategias</div>
        {breakdown.map(b => (
          <div key={b.strategy} style={{ fontWeight: 500 }}>
            {b.strategy}: {b.count} • {b.pnl >= 0 ? '+' : ''}{b.pnl.toFixed(2)}
          </div>
        ))}
        <div style={{ fontWeight: 700, margin: '8px 0 6px' }}>Símbolos top</div>
        {topSymbols.map(s => (
          <div key={s.symbol} style={{ fontWeight: 500 }}>
            {s.symbol}: {s.count} • {s.pnl >= 0 ? '+' : ''}{s.pnl.toFixed(2)}
          </div>
        ))}
        {histData.length > 0 && (
          <>
            <div style={{ fontWeight: 700, margin: '8px 0 6px' }}>Distribución P/L del día</div>
            <div style={{ width: 180, height: 60 }}>
              <BaseEChart option={{
                  tooltip: {
                      trigger: 'item',
                      backgroundColor: '#fff',
                      borderColor: '#ccc',
                      textStyle: { color: '#333' },
                      formatter: (params) => {
                          const d = params.data;
                          return `${fmtCurrency(d.start)} – ${fmtCurrency(d.end)}<br/>${d.value} Trades`;
                      }
                  },
                  grid: { top: 2, right: 6, bottom: 0, left: 6, containLabel: false },
                  xAxis: { type: 'category', show: false, data: histData.map(d => d.bin) },
                  yAxis: { type: 'value', show: false },
                  series: [{
                      type: 'bar',
                      data: histData.map(d => ({
                          value: d.count,
                          start: d.start,
                          end: d.end,
                          itemStyle: { color: d.center >= 0 ? '#10b981' : '#ef4444' }
                      })),
                      barMaxWidth: 6
                  }]
              }} height="100%" />
            </div>
          </>
        )}
      </div>
    </div>
  )
}