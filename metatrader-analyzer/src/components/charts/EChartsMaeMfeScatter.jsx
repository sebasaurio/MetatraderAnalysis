import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsMaeMfeScatter = ({ data, height = "400px" }) => {
    
    const option = useMemo(() => {
        // Separate winners and losers for better styling
        const winners = data.filter(d => d.profit > 0).map(d => [d.mae, d.mfe, d.ticket, d.profit, d.type]);
        const losers = data.filter(d => d.profit <= 0).map(d => [d.mae, d.mfe, d.ticket, d.profit, d.type]);

        return {
            tooltip: {
                formatter: (params) => {
                    const [mae, mfe, ticket, profit, type] = params.data;
                    return `
                        <div style="font-weight: bold; margin-bottom: 4px;">Ticket #${ticket}</div>
                        <div>Type: <span style="color: ${type === 'buy' ? '#34d399' : '#f87171'}">${type}</span></div>
                        <div>MAE: <span style="color: #f87171">${formatCurrency(mae)}</span></div>
                        <div>MFE: <span style="color: #34d399">${formatCurrency(mfe)}</span></div>
                        <div>Profit: <span style="color: ${profit > 0 ? '#34d399' : '#f87171'}">${formatCurrency(profit)}</span></div>
                    `;
                }
            },
            legend: {
                data: ['Winners', 'Losers'],
                top: 0,
                textStyle: { color: '#9ca3af' }
            },
            grid: {
                top: 30,
                right: 30,
                bottom: 30,
                left: 50
            },
            xAxis: {
                name: 'MAE ($)',
                nameLocation: 'middle',
                nameGap: 25,
                type: 'value',
                scale: true,
                axisLabel: { formatter: '{value}' }
            },
            yAxis: {
                name: 'MFE ($)',
                nameLocation: 'middle',
                nameGap: 35,
                type: 'value',
                scale: true,
                axisLabel: { formatter: '{value}' }
            },
            // Enable Zoom
            dataZoom: [
                { type: 'inside', xAxisIndex: 0, filterMode: 'empty' },
                { type: 'inside', yAxisIndex: 0, filterMode: 'empty' },
                { type: 'slider', xAxisIndex: 0, bottom: 0, height: 20 },
                { type: 'slider', yAxisIndex: 0, right: 0, width: 20 }
            ],
            series: [
                {
                    name: 'Winners',
                    type: 'scatter',
                    symbolSize: 8,
                    itemStyle: {
                        color: '#22c55e',
                        opacity: 0.6,
                        borderColor: '#15803d',
                        borderWidth: 1
                    },
                    data: winners
                },
                {
                    name: 'Losers',
                    type: 'scatter',
                    symbolSize: 8,
                    itemStyle: {
                        color: '#ef4444',
                        opacity: 0.6,
                        borderColor: '#b91c1c',
                        borderWidth: 1
                    },
                    data: losers
                }
            ]
        };
    }, [data]);

    return <BaseEChart option={option} height={height} />;
};
