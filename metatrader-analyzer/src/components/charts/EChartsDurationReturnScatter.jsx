import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';

export default function EChartsDurationReturnScatter({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const set = new Set(selectedStrategies);
        const series = selectedStrategies.map((strategy, idx) => {
            const strategyTrades = trades.filter(t => t.strategy === strategy);
            const data = strategyTrades.map(t => [
                Number(t.durationHours) || 0,
                Number(t.netProfit) || 0,
                Number(t.lots) || 0,
                t.ticket,
                t.symbol
            ]);

            const color = COLORS[idx % COLORS.length];
            return {
                name: strategy,
                type: 'scatter',
                data: data,
                symbolSize: (val) => {
                    const lots = val[2];
                    return Math.max(8, Math.min(28, 8 + lots * 6));
                },
                itemStyle: {
                    color,
                    opacity: 0.8,
                    borderColor: '#0f172a',
                    borderWidth: 1
                },
                emphasis: { scale: true, focus: 'series' }
            };
        });

        return {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'item',
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderWidth: 1,
                textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
                padding: [10, 14],
                formatter: (params) => {
                    const [dur, pnl, lots, ticket, symbol] = params.value;
                    return `<div style="font-weight:700;font-size:13px;color:${params.color};margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #1e293b">${params.seriesName}</div>
                        <div style="display:grid;grid-template-columns:auto auto;gap:4px 20px;font-size:11px">
                            <span style="color:#64748b">Ticket</span><span style="color:#e2e8f0;font-weight:500">#${ticket}</span>
                            <span style="color:#64748b">Símbolo</span><span style="color:#e2e8f0;font-weight:500">${symbol}</span>
                            <span style="color:#64748b">Duración</span><span style="color:#e2e8f0;font-weight:600">${dur.toFixed(1)}h</span>
                            <span style="color:#64748b">Retorno</span><span style="font-weight:700;color:${pnl >= 0 ? '#22c55e' : '#ef4444'}">${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}</span>
                            <span style="color:#64748b">Lotes</span><span style="color:#e2e8f0;font-weight:500">${lots.toFixed(2)}</span>
                        </div>`;
                }
            },
            legend: {
                data: selectedStrategies,
                textStyle: { color: '#94a3b8', fontSize: 12, fontFamily: 'Inter, system-ui' },
                bottom: 10,
                icon: 'rect',
                itemWidth: 20,
                itemHeight: 3,
                itemGap: 20
            },
            grid: { top: 20, right: 30, bottom: 60, left: 70 },
            xAxis: {
                type: 'value',
                name: 'Duración (horas)',
                nameLocation: 'middle',
                nameGap: 35,
                nameTextStyle: { color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
                axisLabel: { color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
                splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
                axisLine: { show: false }
            },
            yAxis: {
                type: 'value',
                name: 'Retorno ($)',
                nameLocation: 'middle',
                nameGap: 50,
                nameTextStyle: { color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
                axisLabel: {
                    formatter: (v) => `$${v >= 1000 ? (v/1000).toFixed(1)+'k' : v}`,
                    color: '#64748b',
                    fontSize: 11,
                    fontFamily: 'Inter, system-ui'
                },
                splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
                axisLine: { show: false }
            },
            series
        };
    }, [trades, selectedStrategies]);

    return <BaseEChart option={option} height="500px" />;
}
