import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { COLORS } from '../../shared/constants/colors';

function buildBins(trades, selectedStrategies, binCount = 20) {
    const set = new Set(selectedStrategies);
    const filtered = trades.filter(t => !set.size || set.has(t.strategy));
    const profits = filtered.map(t => Number(t.netProfit || 0));
    const min = Math.min(...profits, 0);
    const max = Math.max(...profits, 0);

    if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) {
        return { categories: [min.toFixed(2)], seriesData: selectedStrategies.map(s => [filtered.filter(t => t.strategy === s).length]) };
    }

    const step = (max - min) / binCount;
    const categories = Array.from({ length: binCount }, (_, i) => `${(min + i * step).toFixed(2)} – ${(min + (i + 1) * step).toFixed(2)}`);
    
    // Initialize series data map: strategy -> array of counts (one per bin)
    const seriesMap = {};
    selectedStrategies.forEach(s => seriesMap[s] = new Array(binCount).fill(0));

    for (const t of filtered) {
        const v = Number(t.netProfit || 0);
        let idx = Math.floor((v - min) / step);
        if (idx < 0) idx = 0;
        if (idx >= binCount) idx = binCount - 1;
        
        if (seriesMap[t.strategy]) {
            seriesMap[t.strategy][idx]++;
        }
    }

    const seriesData = selectedStrategies.map(s => seriesMap[s]);
    return { categories, seriesData };
}

export default function EChartsReturnsHistogram({ trades, selectedStrategies }) {
    const option = useMemo(() => {
        if (!trades || trades.length === 0) return {};

        const { categories, seriesData } = buildBins(trades, selectedStrategies);

        const series = selectedStrategies.map((strategy, idx) => ({
            name: strategy,
            type: 'bar',
            data: seriesData[idx],
            itemStyle: { color: COLORS[idx % COLORS.length] },
            emphasis: { focus: 'series' }
        }));

        return {
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' }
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
                data: categories,
                axisLabel: { 
                    color: '#9ca3af',
                    rotate: 45,
                    interval: 0,
                    fontSize: 10
                },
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
            <h2>Histograma de Retornos por Trade</h2>
            <BaseEChart option={option} height="80vh" />
        </section>
    );
}
