import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';

function stats(values) {
    const arr = [...values].sort((a, b) => a - b);
    const n = arr.length;
    if (!n) return { min: 0, q1: 0, median: 0, q3: 0, max: 0 };
    const q = p => arr[Math.floor((n - 1) * p)];
    return { min: arr[0], q1: q(0.25), median: q(0.5), q3: q(0.75), max: arr[n - 1] };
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

        // Use Boxplot for dispersion
        const boxData = [];
        const strategies = [];
        const outliers = [];

        selectedStrategies.forEach((s, idx) => {
            const arr = byStrategy.get(s);
            if (!arr || arr.length === 0) return;
            
            strategies.push(s);
            
            // Boxplot data: [min, Q1, median, Q3, max]
            // But ECharts boxplot transformer expects raw data usually, or prepared data.
            // Let's compute manually to match logic or use raw data transformer if available.
            // ECharts standard boxplot data: [min, Q1, median, Q3, max]
            const sStats = stats(arr);
            boxData.push([sStats.min, sStats.q1, sStats.median, sStats.q3, sStats.max]);
        });

        return {
            tooltip: {
                trigger: 'item',
                axisPointer: { type: 'shadow' }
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
                data: strategies,
                axisLabel: { color: '#9ca3af' },
                axisLine: { lineStyle: { color: '#374151' } }
            },
            yAxis: {
                type: 'value',
                axisLabel: { color: '#9ca3af' },
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            series: [
                {
                    name: 'Dispersion',
                    type: 'boxplot',
                    data: boxData,
                    itemStyle: {
                        color: '#34d399',
                        borderColor: '#9ca3af'
                    },
                    tooltip: {
                        formatter: function (param) {
                            return [
                                'Experiment ' + param.name + ': ',
                                'upper: ' + param.data[5],
                                'Q3: ' + param.data[4],
                                'median: ' + param.data[3],
                                'Q1: ' + param.data[2],
                                'lower: ' + param.data[1]
                            ].join('<br/>');
                        }
                    }
                }
            ]
        };
    }, [trades, selectedStrategies]);

    return (
        <section className="panel">
            <h2>Dispersión de Retornos (Boxplot)</h2>
            <BaseEChart option={option} height="80vh" />
        </section>
    );
}
