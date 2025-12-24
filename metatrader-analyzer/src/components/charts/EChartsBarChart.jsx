import React, { useMemo } from 'react';
import { BaseEChart } from './BaseEChart';

export const EChartsBarChart = ({ data, dataKey = 'count', categoryKey = 'range', color = '#3b82f6', height = "300px", layout = 'horizontal' }) => {
    
    const option = useMemo(() => {
        if (!data || data.length === 0) return {};

        const isHorizontal = layout === 'horizontal';
        
        const categories = data.map(d => d[categoryKey]);
        const values = data.map(d => ({
            value: d[dataKey],
            itemStyle: { color: d.fill || color }
        }));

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
                axisTick: { alignWithLabel: true }
            } : {
                type: 'value',
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            },
            yAxis: isHorizontal ? {
                type: 'value',
                splitLine: { lineStyle: { type: 'dashed', color: '#374151' } }
            } : {
                type: 'category',
                data: categories,
                axisTick: { alignWithLabel: true }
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
                        color: '#9ca3af'
                    }
                }
            ]
        };
    }, [data, dataKey, categoryKey, color, layout]);

    return <BaseEChart option={option} height={height} />;
};
