import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';

function dayKey(d) {
    if (!d || !d.getFullYear) return '';
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function pearson(x, y) {
    const n = Math.min(x.length, y.length);
    if (!n) return 0;
    let sx = 0, sy = 0;
    for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i] }
    const mx = sx / n, my = sy / n;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
        const vx = x[i] - mx;
        const vy = y[i] - my;
        num += vx * vy;
        dx += vx * vx;
        dy += vy * vy;
    }
    const den = Math.sqrt(dx * dy);
    return den === 0 ? 0 : (num / den);
}

export default function EChartsStrategyCorrelation({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0 || selectedStrategies.length === 0) return {};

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
            for (const dk of dayKeys) arr.push(days.get(dk)[s] || 0);
            seriesMap.set(s, arr);
        }

        const data = [];
        for (let i = 0; i < strategies.length; i++) {
            for (let j = 0; j < strategies.length; j++) {
                const a = seriesMap.get(strategies[i]) || [];
                const b = seriesMap.get(strategies[j]) || [];
                const corr = pearson(a, b);
                data.push([j, i, Number(corr.toFixed(2))]); // x=j, y=i
            }
        }

        return {
            tooltip: {
                position: 'top',
                formatter: (params) => {
                    const [x, y, val] = params.value;
                    return `${strategies[y]} vs ${strategies[x]}: ${val}`;
                }
            },
            grid: {
                top: '10%',
                height: '80%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: strategies,
                axisLabel: { color: '#9ca3af', rotate: 45 },
                splitArea: { show: true }
            },
            yAxis: {
                type: 'category',
                data: strategies,
                axisLabel: { color: '#9ca3af' },
                splitArea: { show: true }
            },
            visualMap: {
                min: -1,
                max: 1,
                calculable: true,
                orient: 'horizontal',
                left: 'center',
                bottom: '0%',
                inRange: {
                    color: ['#ef4444', '#f3f4f6', '#34d399'] // Red -> White/Grey -> Green
                },
                textStyle: { color: '#9ca3af' }
            },
            series: [{
                name: 'Correlation',
                type: 'heatmap',
                data: data,
                label: {
                    show: true,
                    color: '#000' // Better contrast on light/green/red
                },
                itemStyle: {
                    borderColor: '#fff',
                    borderWidth: 1
                }
            }]
        };
    }, [trades, selectedStrategies]);

    return (
        <section className="panel">
            <h2>Correlación entre Estrategias (diaria)</h2>
            <BaseEChart option={option} height="80vh" />
        </section>
    );
}
