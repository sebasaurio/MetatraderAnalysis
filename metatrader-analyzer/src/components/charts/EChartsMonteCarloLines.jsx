import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsMonteCarloLines = ({ data, height = "400px" }) => {
    // data: array of objects { index, original, sim0, sim1, ... }
    
    const option = useMemo(() => {
        if (!data || data.length === 0) return {};

        const series = [];
        
        // 1. Add Simulation Lines (Thin, Gray)
        // We need to find keys starting with 'sim'
        const sampleKey = data[0];
        const simKeys = Object.keys(sampleKey).filter(k => k.startsWith('sim'));
        
        simKeys.forEach(key => {
            series.push({
                name: 'Simulación',
                type: 'line',
                data: data.map(d => d[key]),
                symbol: 'none',
                lineStyle: {
                    width: 1,
                    color: '#9ca3af', // gray-400
                    opacity: 0.2
                },
                silent: true, // No tooltip for individual sim lines to avoid clutter
                animation: false
            });
        });

        // 2. Add Original Line (Bold, Blue/Green)
        series.push({
            name: 'Original',
            type: 'line',
            data: data.map(d => d.original),
            symbol: 'none',
            lineStyle: {
                width: 3,
                color: '#3b82f6' // blue-500
            },
            z: 10 // On top
        });

        return {
            tooltip: {
                trigger: 'axis',
                formatter: (params) => {
                    // Only show Original
                    const original = params.find(p => p.seriesName === 'Original');
                    if (!original) return '';
                    return `
                        <div style="font-weight:bold">Trade #${original.axisValue}</div>
                        <div>Equity Original: <span style="color:#3b82f6">${formatCurrency(original.value)}</span></div>
                    `;
                }
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '3%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                boundaryGap: false,
                data: data.map(d => d.index),
                axisLine: { lineStyle: { color: '#555' } }
            },
            yAxis: {
                type: 'value',
                axisLabel: {
                    formatter: (val) => formatCurrency(val, 0),
                    color: '#aaa'
                },
                splitLine: {
                    lineStyle: { color: '#333' }
                }
            },
            series
        };
    }, [data]);

    return <BaseEChart option={option} height={height} />;
};
