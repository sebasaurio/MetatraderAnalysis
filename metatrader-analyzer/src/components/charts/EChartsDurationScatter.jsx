import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { fmtCurrency } from '../calendar/utils'

export default function EChartsDurationScatter({ trades = [] }) {
  const chartOption = useMemo(() => {
    const data = trades.map(t => {
      const o = t.openTime instanceof Date ? t.openTime : new Date(t.openTime)
      const c = t.closeTime instanceof Date ? t.closeTime : new Date(t.closeTime)
      
      const durationMs = (c && o && !isNaN(c) && !isNaN(o)) ? (c.getTime() - o.getTime()) : 0
      const durationHours = durationMs / (1000 * 60 * 60)
      
      return {
        value: [durationHours, Number(t.netProfit || 0)],
        symbol: t.symbol,
        ticket: t.ticket,
        itemStyle: {
            color: Number(t.netProfit || 0) >= 0 ? 'rgba(16, 185, 129, 0.6)' : 'rgba(239, 68, 68, 0.6)'
        }
      }
    }).filter(d => d.value[0] > 0 && Number.isFinite(d.value[1]))

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params) => {
            const d = params.data;
            return `
                <div style="font-weight:bold">${d.symbol} #${d.ticket}</div>
                <div>Duración: ${d.value[0].toFixed(2)}h</div>
                <div style="color: ${d.value[1] >= 0 ? '#10b981' : '#ef4444'}; font-weight: 700">
                    ${fmtCurrency(d.value[1])}
                </div>
            `;
        },
        backgroundColor: 'var(--panel)',
        borderColor: 'var(--border)',
        textStyle: { color: 'var(--text)' }
      },
      grid: {
        top: 20,
        right: 20,
        bottom: 20,
        left: 60,
        containLabel: true
      },
      xAxis: {
        type: 'value',
        name: 'Duración (h)',
        nameLocation: 'middle',
        nameGap: 25,
        axisLine: { lineStyle: { color: '#374151' } },
        axisLabel: { 
            color: 'var(--muted)',
            formatter: (v) => v > 100 ? v.toFixed(0) : v.toFixed(1)
        },
        splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
      },
      yAxis: {
        type: 'value',
        name: 'P/L',
        axisLine: { lineStyle: { color: '#374151' } },
        axisLabel: {
            formatter: (val) => fmtCurrency(val),
            color: 'var(--muted)'
        },
        splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
      },
      series: [
        {
          type: 'scatter',
          symbolSize: 8,
          data: data
        }
      ]
    }
  }, [trades])

  if (!trades.length) return (
      <div className="panel" style={{ height: 350, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
        Sin datos
      </div>
  )

  return (
    <div className="panel" style={{ height: 350 }}>
      <h3 style={{ margin: '0 0 16px', fontSize: '1rem' }}>Duración vs Beneficio</h3>
      <BaseEChart option={chartOption} height="100%" />
    </div>
  )
}
