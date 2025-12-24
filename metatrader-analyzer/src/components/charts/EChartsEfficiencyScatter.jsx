import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsEfficiencyScatter = ({ data, maxMfe, height = "400px" }) => {
    
    const option = useMemo(() => {
        if (!data) return {};

        // Data: { mfe: number, profit: number, ticket: string, ... }
        // X: mfe, Y: profit
        const points = data.map(d => [d.mfe, d.profit, d.ticket, d.symbol, d.type]);

        const maxVal = maxMfe || 100;

        return {
            tooltip: {
                formatter: (params) => {
                    const [mfe, profit, ticket, symbol, type] = params.data;
                    const efficiency = mfe > 0 ? (profit / mfe) * 100 : 0;
                    return `
                        <div style="font-weight: bold; margin-bottom: 4px;">Ticket #${ticket}</div>
                        <div>${symbol} (${type})</div>
                        <div>MFE: <span style="color: #34d399">${formatCurrency(mfe)}</span></div>
                        <div>Profit: <span style="color: ${profit > 0 ? '#34d399' : '#f87171'}">${formatCurrency(profit)}</span></div>
                        <div>Efficiency: <strong>${efficiency.toFixed(1)}%</strong></div>
                    `;
                }
            },
            grid: {
                top: 30,
                right: 30,
                bottom: 30,
                left: 50
            },
            xAxis: {
                name: 'MFE (Potential)',
                nameLocation: 'middle',
                nameGap: 25,
                type: 'value',
                scale: true
            },
            yAxis: {
                name: 'Realized Profit',
                nameLocation: 'middle',
                nameGap: 35,
                type: 'value',
                scale: true
            },
            series: [
                {
                    type: 'scatter',
                    symbolSize: 8,
                    itemStyle: {
                        color: '#3b82f6',
                        opacity: 0.6,
                        borderColor: '#2563eb',
                        borderWidth: 1
                    },
                    data: points,
                    markLine: {
                        animation: false,
                        lineStyle: {
                            type: 'dashed',
                            color: '#6b7280'
                        },
                        data: [
                            [
                                { coord: [0, 0], symbol: 'none' },
                                { coord: [maxVal, maxVal], symbol: 'none' }
                            ]
                        ]
                    }
                }
            ]
        };
    }, [data, maxMfe]);

    return <BaseEChart option={option} height={height} />;
};
