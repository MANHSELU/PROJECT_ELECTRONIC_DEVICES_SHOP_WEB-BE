import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getCurrentShift } from '../../api/cashReceipts'
import type { CashShift } from '../../types/cash'
import { formatClock } from '../../utils/cashLabels'

export default function ShiftStatusChip() {
  const location = useLocation()
  const [shift, setShift] = useState<CashShift | null>(null)
  const [loaded, setLoaded] = useState<boolean>(false)

  useEffect(() => {
    async function loadShift() {
      try {
        const data = await getCurrentShift()
        setShift(data)
      } catch (err) {
        setShift(null)
      }
      setLoaded(true)
    }
    loadShift()
  }, [location.pathname])

  if (!loaded) {
    return null
  }
  if (shift === null) {
    return (
      <Link to="/admin/shifts" className="notch-sm border border-warning bg-soft px-2 py-0.5 font-display text-xs font-semibold text-warning hover:underline">
        Chưa mở ca
      </Link>
    )
  }
  return (
    <Link to="/admin/shifts" className="notch-sm border border-success bg-soft px-2 py-0.5 font-display text-xs font-semibold text-success hover:underline">
      Ca đang mở từ {formatClock(shift.openedAt)}
    </Link>
  )
}
