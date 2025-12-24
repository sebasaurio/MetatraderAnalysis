import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useToken } from '@chakra-ui/react';

/**
 * Reusable ECharts Wrapper with default dark theme configuration
 */
export const BaseEChart = ({ option, height = '300px', ...props }) => {
    // Basic dark theme colors from Tailwind/Chakra
    const theme = {
        backgroundColor: 'transparent',
        textStyle: {
            fontFamily: 'Inter, system-ui, sans-serif'
        },
        title: {
            textStyle: { color: '#f3f4f6' }
        },
        legend: {
            textStyle: { color: '#9ca3af' }
        },
        tooltip: {
            backgroundColor: '#1f2937',
            borderColor: '#374151',
            textStyle: { color: '#f3f4f6' },
            padding: 10
        },
        grid: {
            containLabel: true,
            left: 10,
            right: 10,
            bottom: 10,
            top: 40,
            borderColor: '#374151'
        },
        xAxis: {
            axisLine: { lineStyle: { color: '#374151' } },
            axisLabel: { color: '#9ca3af' },
            splitLine: { lineStyle: { color: '#374151', type: 'dashed', opacity: 0.3 } }
        },
        yAxis: {
            axisLine: { lineStyle: { color: '#374151' } },
            axisLabel: { color: '#9ca3af' },
            splitLine: { lineStyle: { color: '#374151', type: 'dashed', opacity: 0.3 } }
        },
        dataZoom: [
            {
                type: 'inside',
                xAxisIndex: [0],
                filterMode: 'filter'
            },
            {
                type: 'slider',
                xAxisIndex: [0],
                backgroundColor: '#1f2937',
                fillerColor: 'rgba(59, 130, 246, 0.2)',
                borderColor: '#374151',
                textStyle: { color: '#9ca3af' },
                height: 20,
                bottom: 0
            }
        ]
    };

    const finalOption = useMemo(() => {
        return {
            ...theme,
            ...option,
            grid: { ...theme.grid, ...(option.grid || {}) },
            xAxis: { ...theme.xAxis, ...(option.xAxis || {}) },
            yAxis: { ...theme.yAxis, ...(option.yAxis || {}) },
            tooltip: { ...theme.tooltip, ...(option.tooltip || {}) },
            dataZoom: option.dataZoom || undefined // Only add zoom if explicitly requested or let user override
        };
    }, [option]);

    return (
        <ReactECharts 
            option={finalOption} 
            style={{ height, width: '100%' }} 
            theme="dark" // We use custom theme object but echarts has a built-in 'dark' too
            opts={{ renderer: 'canvas' }}
            {...props}
        />
    );
};
