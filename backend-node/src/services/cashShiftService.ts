import { execute, findAll, findOne, insert, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { addDays, now, toDateText } from '../utils/dates.ts'
import { MAX_NOTE, optionalText, requireBigMoney, requireMoney } from '../utils/inputRules.ts'
import { toPage } from '../utils/page.ts'
import { fixPage, fixSize } from '../utils/paging.ts'
import { findOpenShift, getShiftReceipts } from './paymentReceiptService.ts'

const SHIFT_SQL = 'SELECT s.*, u.user_name AS staff_name FROM cash_shift s LEFT JOIN users u ON u.user_id = s.staff_id'

function toShiftDTO(shift: Row, receipts: any[] | null) {
  const openingCash = shift.opening_cash ?? 0
  const expectedCash = shift.expected_cash ?? 0
  const cashTotal = shift.cash_total ?? 0
  return {
    id: shift.shift_id,
    staffId: shift.staff_id,
    staffName: shift.staff_name,
    openedAt: shift.opened_at,
    openingCash: openingCash,
    closedAt: shift.closed_at,
    countedCash: shift.counted_cash,
    expectedCash: expectedCash,
    difference: shift.difference_amount,
    cashTotal: cashTotal,
    cashRefundTotal: openingCash + cashTotal - expectedCash,
    bankTotal: shift.bank_total ?? 0,
    refundTotal: shift.refund_total ?? 0,
    receiptCount: shift.receipt_count ?? 0,
    note: shift.note,
    status: shift.status,
    receipts: receipts,
  }
}

async function findShift(id: number): Promise<Row> {
  const shift = await findOne(SHIFT_SQL + ' WHERE s.shift_id = ?', [id])
  if (shift === null) {
    throw new AppException('CASH_SHIFT_NOT_FOUND')
  }
  return shift
}

async function saveTotals(shift: Row, receipts: any[]): Promise<void> {
  let cashIn = 0
  let cashOut = 0
  let bankIn = 0
  let refundTotal = 0
  let count = 0
  for (const receipt of receipts) {
    if (receipt.cancelled) {
      continue
    }
    count++
    const isCash = receipt.method === 'CASH'
    if (receipt.type === 'REFUND') {
      refundTotal += receipt.amount
      if (isCash) {
        cashOut += receipt.amount
      }
    } else if (isCash) {
      cashIn += receipt.amount
    } else {
      bankIn += receipt.amount
    }
  }
  shift.cash_total = cashIn
  shift.bank_total = bankIn
  shift.refund_total = refundTotal
  shift.receipt_count = count
  shift.expected_cash = (shift.opening_cash ?? 0) + cashIn - cashOut
  await execute('UPDATE cash_shift SET cash_total = ?, bank_total = ?, refund_total = ?, receipt_count = ?, expected_cash = ? WHERE shift_id = ?', [
    shift.cash_total,
    shift.bank_total,
    shift.refund_total,
    shift.receipt_count,
    shift.expected_cash,
    shift.shift_id,
  ])
}

export async function getCurrentShift(staff: Row) {
  return await transaction(async () => {
    const openShift = await findOpenShift(staff.user_id)
    if (openShift === null) {
      return null
    }
    const shift = await findShift(openShift.shift_id)
    const receipts = await getShiftReceipts(shift.shift_id)
    await saveTotals(shift, receipts)
    return toShiftDTO(shift, receipts)
  })
}

export async function openShift(staff: Row, openingCashInput: number | null) {
  return await transaction(async () => {
    const openingCash = openingCashInput ?? 0
    if (openingCash < 0) {
      throw new AppException('CASH_SHIFT_AMOUNT_INVALID')
    }
    requireMoney(openingCash, 'Tiền đầu ca')
    await lockRow('users', 'user_id', staff.user_id)
    if ((await findOpenShift(staff.user_id)) !== null) {
      throw new AppException('CASH_SHIFT_ALREADY_OPEN')
    }
    const id = await insert('cash_shift', {
      staff_id: staff.user_id,
      opened_at: now(),
      opening_cash: openingCash,
      status: 'OPEN',
      cash_total: 0,
      bank_total: 0,
      refund_total: 0,
      receipt_count: 0,
      expected_cash: openingCash,
    })
    return toShiftDTO(await findShift(id), [])
  })
}

export async function closeCurrentShift(staff: Row, countedCash: number | null, noteInput: string | null) {
  return await transaction(async () => {
    if (countedCash === null) {
      throw new AppException('CASH_SHIFT_COUNTED_REQUIRED')
    }
    if (countedCash < 0) {
      throw new AppException('CASH_SHIFT_AMOUNT_INVALID')
    }
    requireBigMoney(countedCash, 'Tiền mặt đếm được')
    const note = optionalText(noteInput, 'Ghi chú', MAX_NOTE)
    const openShift = await findOpenShift(staff.user_id)
    if (openShift === null) {
      throw new AppException('CASH_SHIFT_NOT_OPEN')
    }
    const shift = await findShift(openShift.shift_id)
    const receipts = await getShiftReceipts(shift.shift_id)
    await saveTotals(shift, receipts)

    const difference = countedCash - shift.expected_cash
    if (difference !== 0 && note === null) {
      throw new AppException('CASH_SHIFT_NOTE_REQUIRED')
    }
    await execute("UPDATE cash_shift SET counted_cash = ?, difference_amount = ?, note = ?, closed_at = ?, status = 'CLOSED' WHERE shift_id = ?", [
      countedCash,
      difference,
      note,
      now(),
      shift.shift_id,
    ])
    return toShiftDTO(await findShift(shift.shift_id), receipts)
  })
}

export async function searchShifts(actor: Row, staffId: number | null, from: string | null, to: string | null, pageInput: number, sizeInput: number) {
  const page = fixPage(pageInput)
  const size = fixSize(sizeInput)
  let staffFilter = staffId ?? 0
  if (actor.role !== 'ADMIN') {
    staffFilter = actor.user_id
  }
  let where = ' WHERE 1 = 1'
  const params: any[] = []
  if (staffFilter !== 0) {
    where += ' AND s.staff_id = ?'
    params.push(staffFilter)
  }
  if (from !== null) {
    where += ' AND s.opened_at >= ?'
    params.push(from)
  }
  if (to !== null) {
    where += ' AND s.opened_at < ?'
    params.push(toDateText(addDays(new Date(to + 'T00:00:00'), 1)))
  }
  return await transaction(async () => {
    const count = await findOne('SELECT COUNT(*) AS total FROM cash_shift s' + where, params)
    const shifts = await findAll(SHIFT_SQL + where + ' ORDER BY s.shift_id DESC LIMIT ? OFFSET ?', [...params, size, page * size])
    const items = []
    for (const shift of shifts) {
      if (shift.status === 'OPEN') {
        await saveTotals(shift, await getShiftReceipts(shift.shift_id))
      }
      items.push(toShiftDTO(shift, null))
    }
    return toPage(items, page, size, count?.total ?? 0)
  })
}

export async function getShift(id: number, actor: Row) {
  return await transaction(async () => {
    const shift = await findShift(id)
    if (actor.role !== 'ADMIN' && shift.staff_id !== actor.user_id) {
      throw new AppException('CASH_SHIFT_FORBIDDEN')
    }
    const receipts = await getShiftReceipts(id)
    if (shift.status === 'OPEN') {
      await saveTotals(shift, receipts)
    }
    return toShiftDTO(shift, receipts)
  })
}
