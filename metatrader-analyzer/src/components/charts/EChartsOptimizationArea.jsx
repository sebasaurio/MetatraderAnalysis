import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsOptimizationArea = ({ data, height = "300px" }) => {
    
    const option = useMemo(() => {
        // Data format: { sl: number, profit: number }
        const xData = data.map(d => d.sl);
        const yData = data.map(d => d.profit);

        return {
            tooltip: {
                trigger: 'axis',
                formatter: (params) => {
                    const param = params[0];
                    if (!param) return '';
                    return `
                        <div>SL Limit: <strong>${formatCurrency(param.axisValue)}</strong></div>
                        <div>Simulated Profit: <strong style="color: ${param.value >= 0 ? '#34d399' : '#f87171'}">${formatCurrency(param.value)}</strong></div>
                    `;
                }
            },
            grid: {
                top: 10,
                right: 10,
                bottom: 20,
                left: 50
            },
            xAxis: {
                type: 'category', // Use category to ensure all SL steps are shown evenly or 'value' if linear
                // Actually 'value' is better if SL steps are not uniform, but here they are.
                // Let's use 'category' for simplicity with the provided array
                data: xData,
                boundaryGap: false
            },
            yAxis: {
                type: 'value',
                axisLabel: {
                    formatter: (value) => `${value >= 1000 ? (value/1000).toFixed(1) + 'k' : value}`
                }
            },
            dataZoom: [
                { type: 'inside' },
                { type: 'slider', height: 20, bottom: 0 }
            ],
            series: [
                {
                    data: yData,
                    type: 'line',
                    smooth: true,
                    symbol: 'none',
                    areaStyle: {
                        color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: 'rgba(59, 130, 246, 0.5)' }, 
                                { offset: 1, color: 'rgba(59, 130, 246, 0.01)' }
                            ]
                        }
                    },
                    lineStyle: {
                        color: '#3b82f6',
                        width: 2
                    }
                }
            ]
        };
    }, [data]);

    return <BaseEChart option={option} height={height} />;
};
