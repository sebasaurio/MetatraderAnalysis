import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';
import { formatCurrency } from '../../shared/config/format';
import { format } from 'date-fns';

const getTime = (v) => {
    if (!v) return 0;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? 0 : d.getTime();
};

export default function EChartsEquityComparison({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0 || !selectedStrategies?.length) return {};

        const strategyTrades = {};
        selectedStrategies.forEach(s => strategyTrades[s] = []);
        trades.forEach(t => {
            if (strategyTrades[t.strategy]) strategyTrades[t.strategy].push(t);
        });

        const series = selectedStrategies.map((strategy, idx) => {
            const sTrades = strategyTrades[strategy];
            sTrades.sort((a, b) => getTime(a.closeTime || a.openTime) - getTime(b.closeTime || b.openTime));

            let cum = 0;
            const data = sTrades.map(t => {
                cum += Number(t.netProfit || 0);
                return [getTime(t.closeTime || t.openTime), cum];
            });

            const color = COLORS[idx % COLORS.length];
            return {
                name: strategy,
                type: 'line',
                data: data,
                showSymbol: false,
                smooth: 0.2,
                lineStyle: { width: 2, color },
                areaStyle: {
                    color: {
                        type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                        colorStops: [
                            { offset: 0, color: color + '50' },
                            { offset: 1, color: color + '03' }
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
                    let html = `<div style="font-size:11px;color:#94a3b8;margin-bottom:8px;border-bottom:1px solid #1e293b;padding-bottom:6px">${date}</div>`;
                    params.forEach(p => {
                        const sign = p.value[1] >= 0 ? '+' : '';
                        html += `<div style="display:flex;justify-content:space-between;align-items:center;gap:24px;margin:4px 0">
                            <span style="display:flex;align-items:center;gap:6px">
                                <span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${p.color}"></span>
                                <span style="color:#cbd5e1">${p.seriesName}</span>
                            </span>
                            <span style="font-weight:700;color:${p.value[1] >= 0 ? '#22c55e' : '#ef4444'}">${sign}${formatCurrency(p.value[1])}</span>
                        </div>`;
                    });
                    return html;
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
                type: 'time',
                axisLabel: {
                    formatter: (value) => format(new Date(value), 'MMM yy'),
                    color: '#64748b',
                    fontSize: 11,
                    fontFamily: 'Inter, system-ui'
                },
                axisLine: { lineStyle: { color: '#1e293b', width: 1 } },
                splitLine: { show: false }
            },
            yAxis: {
                type: 'value',
                axisLabel: {
                    formatter: (v) => {
                        if (Math.abs(v) >= 1000000) return `${(v/1000000).toFixed(1)}M`;
                        if (Math.abs(v) >= 1000) return `${(v/1000).toFixed(0)}k`;
                        return `$${v}`;
                    },
                    color: '#64748b',
                    fontSize: 11,
                    fontFamily: 'Inter, system-ui'
                },
                splitLine: { lineStyle: { type: 'solid', color: '#1e293b', width: 1 } },
                axisLine: { show: false }
            },
            series
        };
    }, [trades, selectedStrategies]);

    return <BaseEChart option={option} height="500px" />;
}
