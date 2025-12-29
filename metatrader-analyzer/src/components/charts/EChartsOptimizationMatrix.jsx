import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';
import * as echarts from 'echarts';

export const EChartsOptimizationMatrix = ({ data, height = "500px" }) => {
    // data structure expected: { matrix: [[x, y, profit], ...], xAxis: [tp1, tp2...], yAxis: [sl1, sl2...] }
    
    const option = useMemo(() => {
        if (!data || !data.matrix || data.matrix.length === 0) return {};

        const { matrix, xAxis, yAxis, maxProfit, bestSL, bestTP } = data;

        // Find min and max for visual map
        const profits = matrix.map(item => item[2]);
        const minVal = Math.min(...profits);
        const maxVal = Math.max(...profits);
        
        // Ensure 0 is centered if range crosses 0
        const maxAbs = Math.max(Math.abs(minVal), Math.abs(maxVal));

        return {
            tooltip: {
                position: 'top',
                formatter: (params) => {
                    const tpIndex = params.data[0];
                    const slIndex = params.data[1];
                    const profit = params.data[2];
                    const tp = xAxis[tpIndex];
                    const sl = yAxis[slIndex];
                    
                    return `
                        <div style="font-weight: bold; margin-bottom: 5px;">Configuración Simulada</div>
                        <div style="display:flex; justify-content:space-between; gap:10px">
                            <span>Take Profit:</span>
                            <span style="font-weight:bold">${tp}</span>
                        </div>
                        <div style="display:flex; justify-content:space-between; gap:10px">
                            <span>Stop Loss:</span>
                            <span style="font-weight:bold">${sl}</span>
                        </div>
                        <div style="margin-top: 5px; border-top: 1px solid #444; padding-top: 5px; font-weight: bold; color: ${profit >= 0 ? '#4ade80' : '#f87171'}">
                            Resultado: ${formatCurrency(profit)}
                        </div>
                    `;
                }
            },
            grid: {
                top: 60,
                right: 80, // Space for visualMap
                bottom: 40,
                left: 60
            },
            xAxis: {
                type: 'category',
                data: xAxis,
                name: 'Take Profit Target',
                nameLocation: 'middle',
                nameGap: 25,
                axisLabel: {
                    formatter: (val) => Math.round(val)
                },
                splitArea: {
                    show: true
                }
            },
            yAxis: {
                type: 'category',
                data: yAxis,
                name: 'Stop Loss Limit',
                nameLocation: 'middle',
                nameGap: 40,
                axisLabel: {
                    formatter: (val) => Math.round(val)
                },
                splitArea: {
                    show: true
                }
            },
            visualMap: {
                min: minVal < 0 ? -maxAbs : minVal,
                max: maxVal > 0 ? maxAbs : maxVal,
                calculable: true,
                orient: 'vertical',
                right: 0,
                top: 'center',
                inRange: {
                    color: ['#ef4444', '#1f2937', '#22c55e'] // Red -> Dark -> Green
                },
                textStyle: {
                    color: '#ccc'
                },
                formatter: (value) => formatCurrency(value)
            },
            series: [{
                name: 'Profit Optimization',
                type: 'heatmap',
                data: matrix,
                emphasis: {
                    itemStyle: {
                        shadowBlur: 10,
                        shadowColor: 'rgba(0, 0, 0, 0.5)',
                        borderColor: '#fff',
                        borderWidth: 1
                    }
                },
                // Mark the best point
                markPoint: {
                    symbol: 'pin',
                    symbolSize: 50,
                    label: {
                        show: true,
                        formatter: 'BEST',
                        color: '#fff',
                        fontSize: 10
                    },
                    itemStyle: {
                        color: '#f59e0b' // Amber for visibility
                    },
                    data: [
                        { 
                            coord: [xAxis.indexOf(bestTP), yAxis.indexOf(bestSL)],
                            value: maxProfit
                        }
                    ]
                }
            }]
        };
    }, [data]);

    return <BaseEChart option={option} height={height} />;
};
