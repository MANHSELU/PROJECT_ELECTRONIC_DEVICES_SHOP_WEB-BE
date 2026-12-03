import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { DataZoomComponent, GridComponent, TitleComponent, ToolboxComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { formatPrice } from '../../utils/formatPrice'
import { getCurrentTheme } from '../../utils/theme'
import type { Theme } from '../../utils/theme'
import type { RevenueByDay } from '../../types/admin'

const ONE_DAY = 24 * 3600 * 1000

echarts.use([LineChart, DataZoomComponent, GridComponent, TitleComponent, ToolboxComponent, TooltipComponent, CanvasRenderer])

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

function readColor(name: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return 'rgb(' + value.split(' ').join(',') + ')'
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

function formatPointerDate(params: { value: unknown }): string {
  return new Date(Number(params.value)).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function buildOption(data: RevenueByDay[]) {
  const points: [string, number][] = []
  for (let i = 0; i < data.length; i++) {
    points.push([data[i].date, data[i].revenue])
  }

  const textColor = readColor('--color-muted')
  const headingColor = readColor('--color-heading')
  const lineColor = readColor('--color-line')
  const cardColor = readColor('--color-card')

  return {
    title: { left: 'center', text: 'Doanh thu theo ngày', textStyle: { color: headingColor } },
    grid: { left: 72, right: 40, top: 64, bottom: 84 },
    tooltip: {
      trigger: 'axis' as const,
      backgroundColor: cardColor,
      borderColor: lineColor,
      textStyle: { color: headingColor },
      position: function (point: number[]) {
        return [point[0], '10%']
      },
      valueFormatter: function (value: unknown) {
        return formatPrice(Number(value))
      },
    },
    toolbox: {
      right: 16,
      iconStyle: { borderColor: textColor },
      feature: {
        dataZoom: { yAxisIndex: 'none' as const, title: { zoom: 'Phóng to vùng', back: 'Quay lại' } },
        restore: { title: 'Khôi phục' },
        saveAsImage: { title: 'Tải ảnh', name: 'doanh-thu', backgroundColor: cardColor },
      },
    },
    xAxis: {
      type: 'time' as const,
      minInterval: ONE_DAY,
      axisLine: { lineStyle: { color: lineColor } },
      axisLabel: { hideOverlap: true, color: textColor, formatter: { year: '{yyyy}', month: 'T{M}', day: '{dd}/{MM}' } },
      axisPointer: { label: { formatter: formatPointerDate } },
    },
    yAxis: {
      type: 'value' as const,
      splitLine: { lineStyle: { color: lineColor } },
      axisLabel: { formatter: formatShortMoney, color: textColor },
    },
    dataZoom: [
      { type: 'inside' as const, start: 0, end: 100, minValueSpan: 6 * ONE_DAY },
      { type: 'slider' as const, start: 0, end: 100, textStyle: { color: textColor }, borderColor: lineColor, minValueSpan: 6 * ONE_DAY },
    ],
    series: [
      {
        name: 'Doanh thu',
        type: 'line' as const,
        symbol: 'none',
        areaStyle: {},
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

  return <div ref={boxRef} className="h-[560px] w-full" role="img" aria-label="Biểu đồ doanh thu theo ngày" />
}
