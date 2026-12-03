import { useEffect, useRef } from 'react'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { DataZoomComponent, GridComponent, TitleComponent, ToolboxComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { formatPrice } from '../../utils/formatPrice'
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

  return {
    title: { left: 'center', text: 'Doanh thu theo ngày' },
    grid: { left: 72, right: 40, top: 64, bottom: 84 },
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
      right: 16,
      feature: {
        dataZoom: { yAxisIndex: 'none' as const, title: { zoom: 'Phóng to vùng', back: 'Quay lại' } },
        restore: { title: 'Khôi phục' },
        saveAsImage: { title: 'Tải ảnh', name: 'doanh-thu' },
      },
    },
    xAxis: {
      type: 'time' as const,
      minInterval: ONE_DAY,
      axisLabel: { hideOverlap: true },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { formatter: formatShortMoney },
    },
    dataZoom: [
      { type: 'inside' as const, start: 0, end: 100, minValueSpan: 6 * ONE_DAY },
      { type: 'slider' as const, start: 0, end: 100, minValueSpan: 6 * ONE_DAY },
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
  const isEmpty = data.length === 0 || (hideWhenEmpty && !hasAnyRevenue(data))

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
  }, [data, isEmpty])

  if (isEmpty) {
    return <p className="py-8 text-center text-muted">Chưa có doanh thu trong khoảng này.</p>
  }

  return (
    <div className="bg-white pt-3">
      <div ref={boxRef} className="h-[560px] w-full" role="img" aria-label="Biểu đồ doanh thu theo ngày" />
    </div>
  )
}
