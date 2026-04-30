import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';

function stats(arr) {
    const s = [...arr].sort((a, b) => a - b);
    const n = s.length;
    if (!n) return { min: 0, q1: 0, median: 0, q3: 0, max: 0 };
    const q = p => s[Math.floor((n - 1) * p)];
    return { min: q(0), q1: q(0.25), median: q(0.5), q3: q(0.75), max: q(1) };
}

export default function EChartsStrategyDispersion({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const set = new Set(selectedStrategies);
        const byStrategy = new Map();
        trades.forEach(t => {
            if (set.size && !set.has(t.strategy)) return;
            const arr = byStrategy.get(t.strategy) || [];
            arr.push(Number(t.netProfit || 0));
            byStrategy.set(t.strategy, arr);
        });

        const strategies = selectedStrategies.filter(s => byStrategy.get(s)?.length);
        const boxData = strategies.map(s => {
            const sStats = stats(byStrategy.get(s));
            return [sStats.min, sStats.q1, sStats.median, sStats.q3, sStats.max];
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
                    const [min, q1, med, q3, max] = params.data;
                    return `<div style="font-weight:700;font-size:13px;color:#e2e8f0;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #1e293b">${params.name}</div>
                        <div style="display:grid;grid-template-columns:auto auto auto;gap:8px 16px;font-size:11px">
                            <span style="color:#64748b">Máximo</span><span style="font-weight:600;color:#22c55e">$${max.toFixed(2)}</span>
                            <span></span>
                            <span style="color:#64748b">Q3 (75%)</span><span style="font-weight:600;color:#e2e8f0">$${q3.toFixed(2)}</span>
                            <span></span>
                            <span style="color:#64748b">Mediana</span><span style="font-weight:700;color:#f1f5f9">$${med.toFixed(2)}</span>
                            <span></span>
                            <span style="color:#64748b">Q1 (25%)</span><span style="font-weight:600;color:#e2e8f0">$${q1.toFixed(2)}</span>
                            <span></span>
                            <span style="color:#64748b">Mínimo</span><span style="font-weight:600;color:#ef4444">$${min.toFixed(2)}</span>
                        </div>`;
                }
            },
            grid: { top: 20, right: 30, bottom: 50, left: 70 },
            xAxis: {
                type: 'category',
                data: strategies,
                axisLabel: { color: '#64748b', fontSize: 10, overflow: 'truncate', width: 90, fontFamily: 'Inter, system-ui' },
                axisLine: { lineStyle: { color: '#1e293b' } }
            },
            yAxis: {
                type: 'value',
                axisLabel: {
                    formatter: (v) => {
                        if (Math.abs(v) >= 1000) return `${(v/1000).toFixed(1)}k`;
                        return `$${v}`;
                    },
                    color: '#64748b',
                    fontSize: 11,
                    fontFamily: 'Inter, system-ui'
                },
                splitLine: { lineStyle: { type: 'solid', color: '#1e293b' } },
                axisLine: { show: false }
            },
            series: [{
                name: 'Dispersión',
                type: 'boxplot',
                data: boxData,
                itemStyle: {
                    color: '#1e293b',
                    borderColor: '#475569',
                    borderWidth: 2,
                    borderRadius: [4, 4, 0, 0]
                },
                emphasis: { itemStyle: { borderColor: '#818cf8', borderWidth: 2 } },
                lineStyle: { color: '#475569', width: 1.5 },
                tooltip: { formatter: () => '' }
            }]
        };
    }, [trades, selectedStrategies]);

    return <BaseEChart option={option} height="450px" />;
}
