import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';

function monthKey(d) {
    if (!d || !d.getFullYear) return '';
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    return `${y}-${m}`;
}

export default function EChartsMonthlyPerformance({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const byMonth = new Map();
        const allMonths = new Set();

        trades.forEach(t => {
            const d = t.closeTime || t.openTime;
            const k = monthKey(typeof d === 'string' ? new Date(d) : d);
            if (!k) return;
            allMonths.add(k);
            const obj = byMonth.get(k) || {};
            obj[t.strategy] = (obj[t.strategy] || 0) + (t.netProfit || 0);
            byMonth.set(k, obj);
        });

        const sortedMonths = Array.from(allMonths).sort();
        const strategies = selectedStrategies.length ? selectedStrategies : Array.from(new Set(trades.map(t => t.strategy)));

        const series = strategies.map((strategy, idx) => {
            const data = sortedMonths.map(m => byMonth.get(m)?.[strategy] || 0);
            const color = COLORS[idx % COLORS.length];
            return {
                name: strategy,
                type: 'bar',
                stack: 'total',
                data: data,
                barMaxWidth: 50,
                barGap: '10%',
                itemStyle: {
                    color: color,
                    borderRadius: [4, 4, 0, 0]
                },
                emphasis: {
                    focus: 'series',
                    itemStyle: { shadowBlur: 15, shadowColor: color + '60' }
                }
            };
        });

        return {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow', shadowStyle: { color: '#1e293b' } },
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderWidth: 1,
                textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
                padding: [10, 14],
                formatter: (params) => {
                    let total = 0;
                    let html = `<div style="font-size:11px;color:#94a3b8;margin-bottom:8px;border-bottom:1px solid #1e293b;padding-bottom:6px">${params[0]?.axisValue}</div>`;
                    params.forEach(p => {
                        if (p.value !== 0) {
                            total += p.value;
                            const sign = p.value >= 0 ? '+' : '';
                            html += `<div style="display:flex;justify-content:space-between;align-items:center;gap:24px;margin:4px 0">
                                <span style="display:flex;align-items:center;gap:6px">
                                    <span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${p.color}"></span>
                                    <span style="color:#cbd5e1">${p.seriesName}</span>
                                </span>
                                <span style="font-weight:700;color:${p.value >= 0 ? '#22c55e' : '#ef4444'}">${sign}$${Math.abs(p.value).toFixed(2)}</span>
                            </div>`;
                        }
                    });
                    const sign = total >= 0 ? '+' : '';
                    html += `<div style="display:flex;justify-content:space-between;align-items:center;gap:24px;margin-top:8px;padding-top:8px;border-top:1px solid #1e293b;font-weight:700">
                        <span style="color:#e2e8f0">Total</span>
                        <span style="color:${total >= 0 ? '#22c55e' : '#ef4444'}">${sign}$${Math.abs(total).toFixed(2)}</span>
                    </div>`;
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
            grid: { top: 20, right: 30, bottom: 60, left: 70 },
            xAxis: {
                type: 'category',
                data: sortedMonths,
                axisLabel: { color: '#64748b', fontSize: 11, rotate: 45, fontFamily: 'Inter, system-ui' },
                axisLine: { lineStyle: { color: '#1e293b' } },
                splitLine: { show: false }
            },
            yAxis: {
                type: 'value',
                axisLabel: {
                    formatter: (v) => {
                        if (Math.abs(v) >= 1000) return `${(v/1000).toFixed(0)}k`;
                        return `$${v}`;
                    },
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
