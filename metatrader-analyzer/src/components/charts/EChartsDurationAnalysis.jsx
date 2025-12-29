import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsDurationAnalysis = ({ data, height = "400px" }) => {
    // data: { scatter: [], buckets: [], correlations: { durationVsMae, durationVsProfit } }
    
    const option = useMemo(() => {
        if (!data || !data.scatter) return {};

        const { scatter, buckets, correlations } = data;
        
        // Convert duration to minutes for scatter
        // Scatter: Duration vs MAE
        // We use a logarithmic scale for duration usually, but let's stick to linear or maybe log if ranges are huge.
        // Let's stick to linear for now, but maybe use hours if max > 120min
        
        const maxDuration = Math.max(...scatter.map(d => d.duration));
        const durationUnit = maxDuration > 180 ? 'h' : 'm';
        const durationDivisor = maxDuration > 180 ? 60 : 1;

        const scatterSeries = {
            name: 'Duration vs MAE',
            type: 'scatter',
            symbolSize: 6,
            itemStyle: { color: '#f43f5e', opacity: 0.6 },
            data: scatter.map(d => [d.duration / durationDivisor, d.mae, d.ticket, d.profit, d.duration]),
            xAxisIndex: 0,
            yAxisIndex: 0
        };

        const barSeries = {
            name: 'Win Rate por Duración',
            type: 'bar',
            data: buckets.map(b => ({
                value: b.winRate,
                itemStyle: {
                    color: b.winRate >= 50 ? '#10b981' : '#f59e0b'
                }
            })),
            xAxisIndex: 1,
            yAxisIndex: 1
        };

        const lineSeries = {
            name: 'Profit Promedio',
            type: 'line',
            yAxisIndex: 2,
            xAxisIndex: 1,
            data: buckets.map(b => b.avgProfit),
            lineStyle: { color: '#3b82f6', width: 3 },
            itemStyle: { color: '#3b82f6' }
        };

        // Ensure we always have default axes even if buckets are empty to avoid "xAxis 1 not found"
        const defaultBuckets = ['< 5m', '5m-30m', '30m-1h', '1h-4h', '4h-24h', '> 24h'];
        const categoryData = buckets.length > 0 ? buckets.map(b => b.label) : defaultBuckets;

        return {
            tooltip: {
                trigger: 'item',
                formatter: (params) => {
                    if (params.seriesType === 'scatter') {
                        const [dur, mae, ticket, profit, rawDur] = params.data;
                        const durationStr = rawDur < 60 ? `${rawDur.toFixed(0)}m` : `${(rawDur/60).toFixed(1)}h`;
                        return `
                            <div style="font-weight:bold">Ticket #${ticket}</div>
                            <div>Duración: ${durationStr}</div>
                            <div>MAE: <span style="color:#ef4444">${mae.toFixed(1)}</span></div>
                            <div>Profit: <span style="color:${profit >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(profit)}</span></div>
                        `;
                    } else {
                        const bucket = buckets[params.dataIndex];
                        if (!bucket) return '';
                        return `
                            <div style="font-weight:bold">${bucket.label}</div>
                            <div>Trades: ${bucket.count}</div>
                            <div>Win Rate: ${bucket.winRate.toFixed(1)}%</div>
                            <div>Avg Profit: ${formatCurrency(bucket.avgProfit)}</div>
                            <div>Avg MAE: ${bucket.avgMae.toFixed(1)}</div>
                        `;
                    }
                }
            },
            grid: [
                { left: '5%', right: '55%', top: '15%', bottom: '10%', containLabel: true },
                { left: '55%', right: '5%', top: '15%', bottom: '10%', containLabel: true }
            ],
            title: [
                { text: `Duración vs MAE (Corr: ${correlations.durationVsMae?.toFixed(2) || 0})`, left: '15%', top: '2%', textStyle: { color: '#ccc', fontSize: 12 } },
                { text: `Rendimiento por Tiempo (Corr PnL: ${correlations.durationVsProfit?.toFixed(2) || 0})`, left: '65%', top: '2%', textStyle: { color: '#ccc', fontSize: 12 } }
            ],
            xAxis: [
                { 
                    type: 'value', 
                    name: `Duración (${durationUnit})`, 
                    gridIndex: 0, 
                    splitLine: { show: false },
                    axisLabel: { color: '#aaa' },
                    axisLine: { lineStyle: { color: '#555' } }
                },
                { 
                    type: 'category', 
                    data: categoryData, 
                    gridIndex: 1, 
                    axisLabel: { color: '#aaa', interval: 0, rotate: 30 },
                    axisLine: { lineStyle: { color: '#555' } }
                }
            ],
            yAxis: [
                { 
                    type: 'value', 
                    name: 'MAE', 
                    gridIndex: 0, 
                    splitLine: { lineStyle: { color: '#333', type: 'dashed' } },
                    axisLabel: { color: '#aaa' },
                    axisLine: { lineStyle: { color: '#555' } }
                },
                { 
                    type: 'value', 
                    name: 'Win Rate %', 
                    gridIndex: 1, 
                    max: 100,
                    splitLine: { show: false },
                    axisLabel: { color: '#aaa' },
                    axisLine: { lineStyle: { color: '#555' } }
                },
                {
                    type: 'value',
                    name: 'Avg Profit',
                    gridIndex: 1,
                    position: 'right',
                    splitLine: { lineStyle: { color: '#333', type: 'dashed' } },
                    axisLabel: { color: '#3b82f6', formatter: (val) => formatCurrency(val) },
                    axisLine: { lineStyle: { color: '#3b82f6' } }
                }
            ],
            series: [scatterSeries, barSeries, lineSeries]
        };
    }, [data]);

    return <BaseEChart option={option} height={height} />;
};
