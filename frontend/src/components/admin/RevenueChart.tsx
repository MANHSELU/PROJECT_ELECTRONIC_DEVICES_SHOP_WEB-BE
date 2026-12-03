import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { DataZoomComponent, GridComponent, ToolboxComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { formatPrice } from '../../utils/formatPrice'
import { getCurrentTheme } from '../../utils/theme'
import type { Theme } from '../../utils/theme'
import type { RevenueByDay } from '../../types/admin'

const ONE_DAY = 24 * 3600 * 1000

echarts.use([LineChart, DataZoomComponent, GridComponent, ToolboxComponent, TooltipComponent, CanvasRenderer])

interface RevenueChartProps {
  data: RevenueByDay[]
  hideWhenEmpty?: boolean
}

function hasAnyRevenue(data: RevenueByDay[]): boolean {
  for (let i = 0; i < data.length; i++) {
    if (data[i].revenue > 0) {
      return true
    }
  }
  return false
}

function readColor(name: string, alpha: number): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const parts = value.split(' ')
  return 'rgba(' + parts.join(',') + ',' + alpha + ')'
}

function formatShortMoney(value: number): string {
  if (value >= 1000000000) {
    return value / 1000000000 + ' tỷ'
  }
  if (value >= 1000000) {
    return value / 1000000 + ' tr'
  }
  if (value >= 1000) {
    return value / 1000 + ' k'
  }
  return String(value)
}

function buildOption(data: RevenueByDay[]) {
  const points: [string, number][] = []
  for (let i = 0; i < data.length; i++) {
    points.push([data[i].date, data[i].revenue])
  }

  const textColor = readColor('--color-muted', 1)
  const lineColor = readColor('--color-line', 1)
  const accentColor = readColor('--color-accent', 1)

  return {
    textStyle: { color: textColor },
    grid: { left: 60, right: 24, top: 44, bottom: 72 },
    tooltip: {
      trigger: 'axis' as const,
      position: function (point: number[]) {
        return [point[0], '10%']
      },
      valueFormatter: function (value: unknown) {
        return formatPrice(Number(value))
      },
    },
    toolbox: {
      right: 8,
      iconStyle: { borderColor: textColor },
      feature: {
        dataZoom: { yAxisIndex: 'none' as const, title: { zoom: 'Phóng to vùng', back: 'Quay lại' } },
        restore: { title: 'Khôi phục' },
        saveAsImage: { title: 'Tải ảnh', name: 'doanh-thu', backgroundColor: readColor('--color-card', 1) },
      },
    },
    xAxis: {
      type: 'time' as const,
      minInterval: ONE_DAY,
      axisLine: { lineStyle: { color: lineColor } },
      axisLabel: { color: textColor, hideOverlap: true, formatter: '{dd}/{MM}' },
    },
    yAxis: {
      type: 'value' as const,
      name: 'Doanh thu (đ)',
      nameTextStyle: { color: textColor },
      splitLine: { lineStyle: { color: lineColor } },
      axisLabel: { color: textColor, formatter: formatShortMoney },
    },
    dataZoom: [
      { type: 'inside' as const, start: 0, end: 100, minValueSpan: 6 * ONE_DAY },
      { type: 'slider' as const, start: 0, end: 100, minValueSpan: 6 * ONE_DAY, textStyle: { color: textColor }, borderColor: lineColor },
    ],
    series: [
      {
        name: 'Doanh thu',
        type: 'line' as const,
        smooth: true,
        smoothMonotone: 'x' as const,
        symbol: 'none',
        lineStyle: { color: accentColor, width: 2 },
        itemStyle: { color: accentColor },
        areaStyle: { color: readColor('--color-accent', 0.28) },
        data: points,
      },
    ],
  }
}

export default function RevenueChart({ data, hideWhenEmpty = false }: RevenueChartProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [theme, setThemeState] = useState<Theme>(getCurrentTheme())
  const isEmpty = data.length === 0 || (hideWhenEmpty && !hasAnyRevenue(data))

  useEffect(() => {
    function handleClassChange() {
      setThemeState(getCurrentTheme())
    }
    const observer = new MutationObserver(handleClassChange)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const box = boxRef.current
    if (box === null) {
      return
    }
    const chart = echarts.init(box)
    chart.setOption(buildOption(data))

    function handleResize() {
      chart.resize()
    }
    const observer = new ResizeObserver(handleResize)
    observer.observe(box)

    return () => {
      observer.disconnect()
      chart.dispose()
    }
  }, [data, theme, isEmpty])

  if (isEmpty) {
    return <p className="py-8 text-center text-muted">Chưa có doanh thu trong khoảng này.</p>
  }

  return <div ref={boxRef} className="h-80 w-full" role="img" aria-label="Biểu đồ doanh thu theo ngày" />
}
