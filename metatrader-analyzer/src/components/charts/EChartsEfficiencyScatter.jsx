import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsEfficiencyScatter({ data, maxMfe }) {
  const option = useMemo(() => {
    if (!data || !data.length) return {}

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params) => {
          const d = params.data
          const efficiency = d.mfe > 0 ? (d.profit / d.mfe) * 100 : 0
          return `
            <div style="font-weight:bold;margin-bottom:4px;border-bottom:1px solid #eee;padding-bottom:4px">
              Ticket: ${d.ticket || 'N/A'}
            </div>
            <div style="font-size:0.85rem">
              <div style="display:flex;justify-content:space-between;gap:12px">
                <span style="color:gray">MFE (Max Potencial):</span> 
                <span style="font-weight:bold;color:#10b981">${formatCurrency(d.mfe)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px">
                <span style="color:gray">Profit Real:</span> 
                <span style="font-weight:bold;color:#4ade80">${formatCurrency(d.profit)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px;margin-top:4px;border-top:1px dashed #444;padding-top:4px">
                <span style="color:gray">Eficiencia:</span> 
                <span style="font-weight:bold;color:${efficiency >= 70 ? '#10b981' : '#fbbf24'}">
                  ${efficiency.toFixed(1)}%
                </span>
              </div>
            </div>
          `
        },
        backgroundColor: 'var(--panel)',
        borderColor: 'var(--border)',
        textStyle: { color: 'var(--text)' }
      },
      grid: {
        left: 50,
        right: 50,
        top: 30,
        bottom: 50,
        containLabel: true
      },
      xAxis: {
        type: 'value',
        name: 'MFE ($)',
        nameLocation: 'middle',
        nameGap: 30,
        min: 0,
        max: maxMfe ? maxMfe * 1.1 : undefined,
        splitLine: {
          lineStyle: {
            type: 'dashed',
            opacity: 0.2
          }
        },
        axisLabel: { 
            color: '#ccc',
            formatter: (val) => formatCurrency(val, 0)
        }
      },
      yAxis: {
        type: 'value',
        name: 'Profit ($)',
        nameLocation: 'middle',
        nameGap: 50,
        min: 0,
        max: maxMfe ? maxMfe * 1.1 : undefined,
        splitLine: {
          lineStyle: {
            type: 'dashed',
            opacity: 0.2
          }
        },
        axisLabel: {
          formatter: (val) => formatCurrency(val, 0),
          color: '#ccc'
        }
      },
      series: [
        {
          type: 'scatter',
          symbolSize: 8,
          data: data.map(d => ({
            value: [d.mfe, d.profit], // x=MFE, y=Profit
            mfe: d.mfe,
            profit: d.profit,
            ticket: d.ticket,
            itemStyle: {
                // Color based on efficiency (Profit / MFE)
                color: (d.profit / (d.mfe || 1)) > 0.7 ? '#10b981' : 
                       (d.profit / (d.mfe || 1)) > 0.4 ? '#fbbf24' : '#ef4444'
            }
          }))
        },
        // Perfect Efficiency Line (Diagonal)
        {
            type: 'line',
            data: [[0, 0], [maxMfe, maxMfe]],
            showSymbol: false,
            lineStyle: {
                type: 'dashed',
                color: '#6b7280',
                width: 1
            },
            tooltip: { show: false }
        }
      ]
    }
  }, [data, maxMfe])

  return <BaseEChart option={option} height="400px" />
}
