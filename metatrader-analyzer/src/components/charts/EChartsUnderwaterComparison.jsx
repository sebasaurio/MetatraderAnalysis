import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';
import { format } from 'date-fns';

function buildUnderwaterSeries(trades, strategy) {
    const stratTrades = trades.filter(t => !strategy || t.strategy === strategy);
    stratTrades.sort((a, b) => {
        const ta = new Date(a.closeTime || a.openTime).getTime();
        const tb = new Date(b.closeTime || b.openTime).getTime();
        return ta - tb;
    });

    let peak = 0;
    let cum = 0;
    const data = [];

    stratTrades.forEach(t => {
        cum += Number(t.netProfit || 0);
        if (cum > peak) peak = cum;
        const dd = peak > 0 ? ((peak - cum) / peak) * 100 : 0;
        data.push([
            new Date(t.closeTime || t.openTime).getTime(),
            -Math.abs(dd)
        ]);
    });

    return data;
}

export default function EChartsUnderwaterComparison({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const strategies = selectedStrategies.length ? selectedStrategies : Array.from(new Set(trades.map(t => t.strategy)));

        const series = strategies.map((strategy, idx) => {
            const color = COLORS[idx % COLORS.length];
            return {
                name: strategy,
                type: 'line',
                data: buildUnderwaterSeries(trades, strategy),
                showSymbol: false,
                smooth: 0.3,
                lineStyle: { width: 2, color },
                areaStyle: {
                    color: {
                        type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [
                            { offset: 0, color: color + '60' },
                            { offset: 1, color: color + '05' }
                        ]
                    }
                },
                emphasis: { focus: 'series', lineStyle: { width: 3 } }
            };
        });

        return {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderWidth: 1,
                textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
                padding: [10, 14],
                formatter: (params) => {
                    if (!params?.length) return '';
                    const date = format(new Date(params[0].axisValue), 'dd MMM yyyy');
                    let html = `<div style="font-size:11px;color:#94a3b8;margin-bottom:8px">${date}</div>`;
                    params.forEach(p => {
                        html += `<div style="display:flex;justify-content:space-between;align-items:center;gap:20px;margin:4px 0">
                            <span style="display:flex;align-items:center;gap:6px">
                                <span style="display:inline-block;width:10px;height:3px;background:${p.color};border-radius:1px"></span>
                                <span style="color:#cbd5e1">${p.seriesName}</span>
                            </span>
                            <span style="font-weight:700;color:#ef4444">${p.value[1].toFixed(2)}%</span>
                        </div>`;
                    });
                    return html;
                }
            },
            legend: {
                data: strategies,
                textStyle: { color: '#94a3b8', fontSize: 12, fontFamily: 'Inter, system-ui' },
                bottom: 10,
                icon: 'rect',
                itemWidth: 20,
                itemHeight: 3,
                itemGap: 20
            },
            grid: { top: 20, right: 30, bottom: 60, left: 60 },
            xAxis: {
                type: 'time',
                axisLabel: {
                    formatter: (value) => format(new Date(value), 'MMM yy'),
                    color: '#64748b',
                    fontSize: 11,
                    fontFamily: 'Inter, system-ui'
                },
                axisLine: { lineStyle: { color: '#1e293b' } },
                splitLine: { show: false }
            },
            yAxis: {
                type: 'value',
                name: 'Drawdown (%)',
                nameLocation: 'middle',
                nameGap: 45,
                nameTextStyle: { color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
                axisLabel: { formatter: (v) => `${v.toFixed(0)}%`, color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
                splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
                axisLine: { show: false }
            },
            series
        };
    }, [trades, selectedStrategies]);

    return <BaseEChart option={option} height="500px" />;
}
