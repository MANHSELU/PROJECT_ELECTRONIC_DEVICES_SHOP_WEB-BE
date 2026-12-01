import { getChangePercent } from '../../utils/overview'

interface OverviewKpiCardProps {
  label: string
  valueText: string
  current: number
  previous: number
  isRate: boolean
}

interface ChangeInfo {
  text: string
  className: string
}

function getChangeClass(difference: number): string {
  if (difference > 0) {
    return 'text-success'
  }
  if (difference < 0) {
    return 'text-danger'
  }
  return 'text-muted'
}

function getArrow(difference: number): string {
  if (difference > 0) {
    return '▲ +'
  }
  if (difference < 0) {
    return '▼ '
  }
  return ''
}

function buildChange(current: number, previous: number, isRate: boolean): ChangeInfo {
  const difference = current - previous
  if (isRate) {
    const points = Math.round(difference * 10) / 10
    return { text: getArrow(points) + points.toLocaleString('vi-VN') + ' điểm %', className: getChangeClass(points) }
  }
  const percent = getChangePercent(current, previous)
  if (percent === null) {
    if (current > 0) {
      return { text: '▲ Mới', className: 'text-success' }
    }
    return { text: 'Không đổi', className: 'text-muted' }
  }
  return { text: getArrow(percent) + percent.toLocaleString('vi-VN') + '%', className: getChangeClass(percent) }
}

export default function OverviewKpiCard({ label, valueText, current, previous, isRate }: OverviewKpiCardProps) {
  const change = buildChange(current, previous, isRate)
  return (
    <div className="notch border border-line bg-card p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-mono text-xl font-bold text-heading">{valueText}</p>
      <p className={'mt-1 text-xs font-semibold ' + change.className}>
        {change.text}
        <span className="font-normal text-muted"> so với kỳ trước</span>
      </p>
    </div>
  )
}
