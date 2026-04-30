import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';

function buildBins(trades, selectedStrategies, binCount = 30) {
    const set = new Set(selectedStrategies);
    const filtered = trades.filter(t => !set.size || set.has(t.strategy));
    const profits = filtered.map(t => Number(t.netProfit || 0));
    const min = Math.min(...profits, 0);
    const max = Math.max(...profits, 0);

    if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) {
        return { categories: ['0'], seriesData: [[0]], strategies: [] };
    }

    const step = (max - min) / binCount;
    const categories = Array.from({ length: binCount }, (_, i) => {
        const start = (min + i * step).toFixed(0);
        return `$${start}`;
    });

    const seriesMap = {};
    const strategies = selectedStrategies.length ? selectedStrategies : Array.from(new Set(trades.map(t => t.strategy)));
    strategies.forEach(s => seriesMap[s] = new Array(binCount).fill(0));

    for (const t of filtered) {
        const v = Number(t.netProfit || 0);
        let idx = Math.floor((v - min) / step);
        if (idx < 0) idx = 0;
        if (idx >= binCount) idx = binCount - 1;
        if (seriesMap[t.strategy]) seriesMap[t.strategy][idx]++;
    }

    const seriesData = strategies.map(s => seriesMap[s]);
    return { categories, seriesData, strategies };
}

export default function EChartsReturnsHistogram({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const { categories, seriesData, strategies } = buildBins(trades, selectedStrategies);

        const series = strategies.map((strategy, idx) => {
            const color = COLORS[idx % COLORS.length];
            return {
                name: strategy,
                type: 'bar',
                data: seriesData[idx],
                barMaxWidth: 35,
                itemStyle: {
                    color: color,
                    borderRadius: [2, 2, 0, 0]
                },
                emphasis: { focus: 'series', itemStyle: { opacity: 0.85 } }
            };
        });

        return {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' },
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderWidth: 1,
                textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
                padding: [10, 14],
                formatter: (params) => {
                    let total = params.reduce((s, p) => s + p.value, 0);
                    let html = `<div style="font-size:11px;color:#94a3b8;margin-bottom:8px">Trades: ${params[0]?.axisValue}</div>`;
                    params.forEach(p => {
                        if (p.value > 0) {
                            html += `<div style="display:flex;justify-content:space-between;gap:20px;margin:3px 0">
                                <span style="display:flex;align-items:center;gap:6px">
                                    <span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${p.color}"></span>
                                    <span style="color:#cbd5e1">${p.seriesName}</span>
                                </span>
                                <span style="font-weight:600;color:#e2e8f0">${p.value}</span>
                            </div>`;
                        }
                    });
                    html += `<div style="border-top:1px solid #1e293b;margin-top:6px;padding-top:6px;font-weight:700;color:#e2e8f0">Total: ${total}</div>`;
                    return html;
                }
            },
            legend: {
                data: strategies,
                textStyle: { color: '#94a3b8', fontSize: 12, fontFamily: 'Inter, system-ui' },
                bottom: 10,
                icon: 'rect',
                itemWidth: 16,
                itemHeight: 3,
                itemGap: 16
            },
            grid: { top: 20, right: 20, bottom: 60, left: 60 },
            xAxis: {
                type: 'category',
                data: categories,
                axisLabel: {
                    color: '#64748b',
                    fontSize: 10,
                    interval: Math.floor(categories.length / 6),
                    fontFamily: 'Inter, system-ui'
                },
                axisLine: { lineStyle: { color: '#1e293b' } },
                splitLine: { show: false }
            },
            yAxis: {
                type: 'value',
                axisLabel: { color: '#64748b', fontSize: 11, fontFamily: 'Inter, system-ui' },
                splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
                axisLine: { show: false }
            },
            series
        };
    }, [trades, selectedStrategies]);

    return <BaseEChart option={option} height="450px" />;
}
