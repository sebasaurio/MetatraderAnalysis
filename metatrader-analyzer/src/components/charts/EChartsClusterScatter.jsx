import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsClusterScatter = ({ data, height = "400px" }) => {
    // data: { points: [{ mae, mfe, cluster, ticket, profit }], centroids: [{ id, mae, mfe, count }] }
    
    const option = useMemo(() => {
        if (!data || !data.points) return {};

        const { points, centroids } = data;
        
        // Define colors for clusters
        const colors = ['#f43f5e', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
        
        const series = centroids.map((centroid, index) => {
            const clusterPoints = points.filter(p => p.cluster === index);
            return {
                name: `Grupo ${index + 1} (${centroid.count} trades)`,
                type: 'scatter',
                symbolSize: 8,
                itemStyle: {
                    color: colors[index % colors.length],
                    opacity: 0.7
                },
                data: clusterPoints.map(p => [p.mae, p.mfe, p.ticket, p.profit, p.cluster]),
                markPoint: {
                    symbol: 'pin',
                    symbolSize: 40,
                    label: {
                        show: true,
                        formatter: `${index + 1}`,
                        color: '#fff',
                        fontWeight: 'bold'
                    },
                    itemStyle: {
                        color: colors[index % colors.length]
                    },
                    data: [
                        { coord: [centroid.mae, centroid.mfe], name: 'Centroide' }
                    ]
                }
            };
        });

        return {
            tooltip: {
                trigger: 'item',
                formatter: (params) => {
                    if (params.componentType === 'markPoint') {
                        return `<b>Centroide Grupo ${params.data.coord ? parseInt(params.seriesName.split(' ')[1]) : ''}</b><br/>Promedio MAE: ${params.data.coord[0].toFixed(1)}<br/>Promedio MFE: ${params.data.coord[1].toFixed(1)}`;
                    }
                    const [mae, mfe, ticket, profit] = params.data;
                    return `
                        <div style="font-weight:bold">Ticket #${ticket}</div>
                        <div>MAE: <span style="color:#ef4444">${mae.toFixed(1)}</span></div>
                        <div>MFE: <span style="color:#22c55e">${mfe.toFixed(1)}</span></div>
                        <div>Profit: <span style="color:${profit >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(profit)}</span></div>
                    `;
                }
            },
            legend: {
                top: 0,
                textStyle: { color: '#ccc' }
            },
            grid: {
                left: '5%',
                right: '5%',
                bottom: '10%',
                top: '15%',
                containLabel: true
            },
            xAxis: {
                name: 'MAE (Maximum Adverse Excursion)',
                type: 'value',
                nameLocation: 'middle',
                nameGap: 30,
                axisLabel: { color: '#aaa' },
                splitLine: { show: false },
                axisLine: { lineStyle: { color: '#555' } }
            },
            yAxis: {
                name: 'MFE (Maximum Favorable Excursion)',
                type: 'value',
                nameLocation: 'middle',
                nameGap: 40,
                axisLabel: { color: '#aaa' },
                splitLine: { lineStyle: { color: '#333', type: 'dashed' } },
                axisLine: { lineStyle: { color: '#555' } }
            },
            series: series
        };
    }, [data]);

    return <BaseEChart option={option} height={height} />;
};
