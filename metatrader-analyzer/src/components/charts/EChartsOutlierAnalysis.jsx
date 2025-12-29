import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsOutlierAnalysis = ({ data, height = "400px" }) => {
    // data: { anomalies: [], scatter: [], threshold, stats: { meanDist, stdDevDist } }
    
    const option = useMemo(() => {
        if (!data || !data.scatter) return {};

        const { scatter, threshold } = data;
        
        // Split data into normal and outliers
        const normalPoints = scatter.filter(p => p.dist <= threshold);
        const outlierPoints = scatter.filter(p => p.dist > threshold);

        return {
            tooltip: {
                trigger: 'item',
                formatter: (params) => {
                    // Handle MarkPoint (Diamond symbols for outliers)
                    if (params.componentType === 'markPoint') {
                        return `<div style="font-weight:bold; color: #f43f5e">⚠️ Outlier Detectado</div>`;
                    }

                    // Safety check for array destructuring
                    if (!Array.isArray(params.data)) return '';

                    const [mae, mfe, ticket, profit, dist] = params.data;
                    const isOutlier = dist > threshold;
                    return `
                        <div style="font-weight:bold; color:${isOutlier ? '#f87171' : '#ccc'}">
                            ${isOutlier ? '⚠️ ANOMALÍA DETECTADA' : 'Trade Normal'}
                        </div>
                        <hr style="border-color: #555; margin: 5px 0;" />
                        <div>Ticket: #${ticket}</div>
                        <div>MAE: <span style="color:#ef4444">${mae.toFixed(1)}</span></div>
                        <div>MFE: <span style="color:#22c55e">${mfe.toFixed(1)}</span></div>
                        <div>Profit: <span style="color:${profit >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(profit)}</span></div>
                        <div style="margin-top:5px; font-size:0.9em; color:#888">Score de Rareza: ${dist.toFixed(4)}</div>
                    `;
                }
            },
            legend: {
                top: 0,
                textStyle: { color: '#ccc' },
                data: ['Trades Normales', 'Anomalías (Outliers)']
            },
            grid: {
                left: '5%',
                right: '5%',
                bottom: '10%',
                top: '15%',
                containLabel: true
            },
            xAxis: {
                name: 'MAE (Adverse)',
                type: 'value',
                nameLocation: 'middle',
                nameGap: 30,
                axisLabel: { color: '#aaa' },
                splitLine: { show: false },
                axisLine: { lineStyle: { color: '#555' } }
            },
            yAxis: {
                name: 'MFE (Favorable)',
                type: 'value',
                nameLocation: 'middle',
                nameGap: 40,
                axisLabel: { color: '#aaa' },
                splitLine: { lineStyle: { color: '#333', type: 'dashed' } },
                axisLine: { lineStyle: { color: '#555' } }
            },
            series: [
                {
                    name: 'Trades Normales',
                    type: 'scatter',
                    symbolSize: 6,
                    itemStyle: {
                        color: '#3b82f6',
                        opacity: 0.3
                    },
                    data: normalPoints.map(p => [p.mae, p.mfe, p.ticket, p.profit, p.dist])
                },
                {
                    name: 'Anomalías (Outliers)',
                    type: 'scatter',
                    symbol: 'diamond',
                    symbolSize: 12,
                    itemStyle: {
                        color: '#f43f5e',
                        opacity: 1,
                        shadowBlur: 10,
                        shadowColor: '#f43f5e'
                    },
                    data: outlierPoints.map(p => [p.mae, p.mfe, p.ticket, p.profit, p.dist]),
                    markPoint: {
                        data: outlierPoints.map(p => ({
                            name: 'Outlier',
                            coord: [p.mae, p.mfe],
                            value: '!',
                            itemStyle: { color: '#f43f5e' }
                        })),
                        symbolSize: 30
                    }
                }
            ]
        };
    }, [data]);

    return <BaseEChart option={option} height={height} />;
};
