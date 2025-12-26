import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';
import { formatCurrency } from '../../shared/config/format';

export const EChartsBarChart = ({ 
    data, 
    dataKey = 'count', 
    categoryKey = 'range', 
    color = '#3b82f6', 
    height = "300px", 
    layout = 'horizontal',
    isMini = false
}) => {
    
    const option = useMemo(() => {
        if (!data || data.length === 0) return {};

        const isHorizontal = layout === 'horizontal';
        
        const categories = data.map(d => d[categoryKey]);
        const values = data.map(d => ({
            value: d[dataKey],
            itemStyle: { color: d.fill || color }
        }));

        if (isMini) {
            return {
                grid: { top: 2, right: 5, bottom: 2, left: 5 },
                tooltip: {
                    trigger: 'axis',
                    formatter: (params) => {
                        return `<div style="font-weight:bold">${formatCurrency(params[0].value)}</div>`;
                    },
                    confine: true
                },
                xAxis: { type: 'category', data: categories, show: false },
                yAxis: { type: 'value', show: false },
                series: [{
                    type: 'bar',
                    data: values,
                    barWidth: '60%'
                }]
            };
        }

        return {
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'shadow' }
            },
            grid: {
                top: 20,
                right: 30,
                bottom: 20,
                left: 50,
                containLabel: true
            },
            xAxis: isHorizontal ? {
                type: 'category',
                data: categories,
                axisTick: { alignWithLabel: true },
                axisLabel: { color: '#9ca3af' }
            } : {
                type: 'value',
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } },
                axisLabel: { color: '#9ca3af' }
            },
            yAxis: isHorizontal ? {
                type: 'value',
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } },
                axisLabel: { color: '#9ca3af' }
            } : {
                type: 'category',
                data: categories,
                axisTick: { alignWithLabel: true },
                axisLabel: { color: '#9ca3af' }
            },
            series: [
                {
                    name: 'Count',
                    type: 'bar',
                    barWidth: '60%',
                    data: values,
                    label: {
                        show: true,
                        position: isHorizontal ? 'top' : 'right',
                        color: '#9ca3af',
                        formatter: (params) => params.value
                    }
                }
            ]
        };
    }, [data, dataKey, categoryKey, color, layout, isMini]);

    return <BaseEChart option={option} height={height} />;
};
