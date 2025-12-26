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
        const set = new Set(selectedStrategies);

        // Collect all months
        const allMonths = new Set();

        trades.forEach(t => {
            if (set.size && !set.has(t.strategy)) return;
            const d = t.closeTime || t.openTime;
            const k = monthKey(typeof d === 'string' ? new Date(d) : d);
            if (!k) return;
            
            allMonths.add(k);

            const obj = byMonth.get(k) || {};
            obj[t.strategy] = (obj[t.strategy] || 0) + (t.netProfit || 0);
            byMonth.set(k, obj);
        });

        const sortedMonths = Array.from(allMonths).sort();

        const series = selectedStrategies.map((strategy, idx) => {
            const data = sortedMonths.map(m => {
                const val = byMonth.get(m)?.[strategy] || 0;
                return val;
            });

            return {
                name: strategy,
                type: 'bar',
                stack: 'total',
                data: data,
                itemStyle: { color: COLORS[idx % COLORS.length] },
                emphasis: { focus: 'series' }
            };
        });

        return {
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' },
                formatter: (params) => {
                    let total = 0;
                    let html = `<div>${params[0].axisValue}</div>`;
                    params.forEach(p => {
                        const val = p.value;
                        if (val !== 0) {
                            html += `<div style="color:${p.color}">${p.seriesName}: ${val.toFixed(2)}</div>`;
                            total += val;
                        }
                    });
                    html += `<div style="border-top:1px solid #ccc; margin-top:5px; padding-top:5px; font-weight:bold">Total: ${total.toFixed(2)}</div>`;
                    return html;
                }
            },
            legend: {
                data: selectedStrategies,
                textStyle: { color: '#9ca3af' },
                bottom: 0
            },
            grid: {
                top: 20,
                right: 20,
                bottom: 60,
                left: 60,
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: sortedMonths,
                axisLabel: { color: '#9ca3af', rotate: 45 },
                axisLine: { lineStyle: { color: '#374151' } }
            },
            yAxis: {
                type: 'value',
                axisLabel: { color: '#9ca3af' },
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            series: series
        };
    }, [trades, selectedStrategies]);

    return (
        <section className="panel">
            <h2>Rendimiento Mensual (apilado)</h2>
            <BaseEChart option={option} height="80vh" />
        </section>
    );
}
