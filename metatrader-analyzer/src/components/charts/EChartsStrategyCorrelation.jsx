import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';

function dayKey(d) {
    if (!d || !d.getFullYear) return '';
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
}

function pearson(x, y) {
    const n = Math.min(x.length, y.length);
    if (!n) return 0;
    let sx = 0, sy = 0;
    for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i]; }
    const mx = sx / n, my = sy / n;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
        const vx = x[i] - mx, vy = y[i] - my;
        num += vx * vy;
        dx += vx * vx;
        dy += vy * vy;
    }
    const den = Math.sqrt(dx * dy);
    return den === 0 ? 0 : num / den;
}

export default function EChartsStrategyCorrelation({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0 || !selectedStrategies?.length) return {};

        const set = new Set(selectedStrategies);
        const days = new Map();

        trades.forEach(t => {
            if (set.size && !set.has(t.strategy)) return;
            const d = t.closeTime || t.openTime;
            const date = typeof d === 'string' ? new Date(d) : d;
            const k = dayKey(date);
            if (!k) return;
            const row = days.get(k) || {};
            row[t.strategy] = (row[t.strategy] || 0) + (t.netProfit || 0);
            days.set(k, row);
        });

        const dayKeys = Array.from(days.keys()).sort();
        const strategies = Array.from(new Set(selectedStrategies));
        const seriesMap = new Map();

        for (const s of strategies) {
            const arr = [];
            for (const dk of dayKeys) arr.push(days.get(dk)?.[s] || 0);
            seriesMap.set(s, arr);
        }

        const data = [];
        for (let i = 0; i < strategies.length; i++) {
            for (let j = 0; j < strategies.length; j++) {
                const corr = pearson(seriesMap.get(strategies[i]) || [], seriesMap.get(strategies[j]) || []);
                data.push([j, i, Number(corr.toFixed(2))]);
            }
        }

        return {
            backgroundColor: 'transparent',
            tooltip: {
                position: 'top',
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderWidth: 1,
                textStyle: { color: '#f1f5f9', fontSize: 12, fontFamily: 'Inter, system-ui' },
                padding: [10, 14],
                formatter: (params) => {
                    const [x, y, val] = params.value;
                    const intensity = Math.abs(val);
                    const color = val > 0.3 ? '#22c55e' : val < -0.3 ? '#ef4444' : '#94a3b8';
                    return `<div style="text-align:center">
                        <div style="font-size:11px;color:#94a3b8;margin-bottom:4px">Correlación</div>
                        <div style="font-size:13px;font-weight:700;color:#e2e8f0;margin-bottom:4px">${strategies[y]}</div>
                        <div style="font-size:11px;color:#64748b;margin-bottom:6px">vs</div>
                        <div style="font-size:13px;font-weight:700;color:#e2e8f0;margin-bottom:6px">${strategies[x]}</div>
                        <div style="font-size:22px;font-weight:800;color:${color}">${val > 0 ? '+' : ''}${val}</div>
                        <div style="font-size:10px;color:#64748b;margin-top:2px">${intensity > 0.7 ? 'Fuerte' : intensity > 0.3 ? 'Moderada' : intensity > 0 ? 'Débil' : intensity > -0.3 ? 'Débil' : intensity > -0.7 ? 'Moderada' : 'Fuerte'}</div>
                    </div>`;
                }
            },
            grid: { top: 10, right: 10, bottom: 10, left: 10 },
            xAxis: {
                type: 'category',
                data: strategies,
                axisLabel: { color: '#64748b', fontSize: 9, rotate: 45, fontFamily: 'Inter, system-ui' },
                splitArea: { show: false }
            },
            yAxis: {
                type: 'category',
                data: strategies,
                axisLabel: { color: '#64748b', fontSize: 9, fontFamily: 'Inter, system-ui' },
                splitArea: { show: false }
            },
            visualMap: {
                min: -1, max: 1, calculable: false,
                orient: 'horizontal', left: 'center', bottom: 45,
                inRange: {
                    color: ['#dc2626', '#f87171', '#fbbf24', '#94a3b8', '#4ade80', '#16a34a']
                },
                textStyle: { color: '#94a3b8', fontSize: 10, fontFamily: 'Inter, system-ui' },
                itemHeight: 100, itemWidth: 14
            },
            series: [{
                name: 'Correlación',
                type: 'heatmap',
                data: data,
                label: { show: true, color: '#fff', fontSize: 10, fontWeight: 600, fontFamily: 'Inter, system-ui' },
                itemStyle: { borderColor: '#0f172a', borderWidth: 2 },
                emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(99,102,241,0.5)' } }
            }]
        };
    }, [trades, selectedStrategies]);

    return <BaseEChart option={option} height="520px" />;
}
