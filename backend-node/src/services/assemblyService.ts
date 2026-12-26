import { execute, findAll, findOne, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import { trimOrNull } from '../utils/inputRules.ts'
import { writeHistory } from './orderCancelService.ts'
import { sendStatusChanged } from './orderEmailService.ts'
import { copyLine, createProcurement } from './orderLineService.ts'

export interface AssemblyIssue {
  orderDetailId: number | null
  quantity: number | null
  note: string | null
}

const JOB_SQL =
  'SELECT o.*, t.user_name AS technician_name, c.user_name AS account_name' +
  ' FROM orders o' +
  ' LEFT JOIN users t ON t.user_id = o.assigned_technician_id' +
  ' LEFT JOIN users c ON c.user_id = o.user_id'

async function findLines(orderId: number): Promise<Row[]> {
  return await findAll(
    'SELECT d.*, p.product_name FROM order_detail d LEFT JOIN products p ON p.product_id = d.product_id WHERE d.order_id = ? ORDER BY d.order_detail_id ASC',
    [orderId],
  )
}

function toLineDTO(line: Row) {
  return {
    orderDetailId: line.order_detail_id,
    name: line.name ?? line.product_name,
    spec: line.spec,
    quantity: line.quantity,
    lineType: line.line_type,
    fulfillment: line.fulfillment,
  }
}

async function toJobDTO(order: Row) {
  const lines = await findLines(order.order_id)
  return {
    orderId: order.order_id,
    orderCode: order.order_code,
    status: order.status,
    customerName: order.customer_name ?? order.receiver_name ?? order.account_name,
    assignedTechnicianId: order.assigned_technician_id,
    assignedTechnicianName: order.technician_name,
    assemblyNote: order.assembly_note,
    assemblyStartedAt: order.assembly_started_at,
    assemblyFinishedAt: order.assembly_finished_at,
    createdAt: order.created_at,
    lines: lines.map(toLineDTO),
  }
}

async function findAssemblyOrder(orderId: number): Promise<Row> {
  const order = await findOne(JOB_SQL + ' WHERE o.order_id = ?', [orderId])
  if (order === null) {
    throw new AppException('ORDER_NOT_FOUND')
  }
  if (order.needs_assembly !== true) {
    throw new AppException('ASSEMBLY_STATE_INVALID')
  }
  return order
}

function checkCanWork(order: Row, actor: Row): void {
  if (order.assigned_technician_id !== actor.user_id) {
    throw new AppException('ASSEMBLY_NOT_ASSIGNED')
  }
}

async function changeStatus(order: Row, newStatus: string, actor: Row, note: string): Promise<void> {
  await execute('UPDATE orders SET status = ? WHERE order_id = ?', [newStatus, order.order_id])
  await writeHistory(order.order_id, order.status, newStatus, actor.email, note)
  await sendStatusChanged(order.order_id, null)
}

async function getJob(orderId: number) {
  return await toJobDTO(await findAssemblyOrder(orderId))
}

export async function listJobs() {
  const orders = await findAll(
    JOB_SQL +
      " WHERE o.needs_assembly = true AND (o.status IN ('WAITING_ASSEMBLY', 'ASSEMBLING')" +
      " OR (o.status = 'WAITING_STOCK' AND o.assigned_technician_id IS NOT NULL))" +
      ' ORDER BY o.created_at ASC, o.order_id ASC',
  )
  const jobs = []
  for (const order of orders) {
    jobs.push(await toJobDTO(order))
  }
  return jobs
}

export async function claim(orderId: number, actor: Row) {
  return await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findAssemblyOrder(orderId)
    if (order.assigned_technician_id !== null) {
      throw new AppException('ASSEMBLY_ALREADY_CLAIMED')
    }
    if (order.status !== 'WAITING_ASSEMBLY') {
      throw new AppException('ASSEMBLY_STATE_INVALID')
    }
    await execute('UPDATE orders SET assigned_technician_id = ? WHERE order_id = ?', [actor.user_id, orderId])
    return await getJob(orderId)
  })
}

export async function start(orderId: number, actor: Row) {
  return await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findAssemblyOrder(orderId)
    checkCanWork(order, actor)
    if (order.status !== 'WAITING_ASSEMBLY') {
      throw new AppException('ASSEMBLY_STATE_INVALID')
    }
    if (order.assembly_started_at === null) {
      await execute('UPDATE orders SET assembly_started_at = ? WHERE order_id = ?', [now(), orderId])
    }
    await changeStatus(order, 'ASSEMBLING', actor, 'Bắt đầu lắp ráp')
    return await getJob(orderId)
  })
}

export async function finish(orderId: number, noteInput: string | null, actor: Row) {
  return await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findAssemblyOrder(orderId)
    checkCanWork(order, actor)
    if (order.status !== 'ASSEMBLING') {
      throw new AppException('ASSEMBLY_STATE_INVALID')
    }
    const note = trimOrNull(noteInput)
    if (note === null) {
      throw new AppException('ASSEMBLY_NOTE_REQUIRED')
    }
    await execute('UPDATE orders SET assembly_note = ?, assembly_finished_at = ? WHERE order_id = ?', [note.substring(0, 2000), now(), orderId])
    await changeStatus(order, 'READY', actor, 'Lắp ráp xong')
    return await getJob(orderId)
  })
}

export async function reportIssue(orderId: number, request: AssemblyIssue | null, actor: Row) {
  return await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findAssemblyOrder(orderId)
    checkCanWork(order, actor)
    if (order.status !== 'ASSEMBLING' && order.status !== 'WAITING_ASSEMBLY') {
      throw new AppException('ASSEMBLY_STATE_INVALID')
    }
    if (request === null) {
      throw new AppException('ASSEMBLY_ISSUE_INVALID')
    }
    const note = trimOrNull(request.note)
    if (note === null) {
      throw new AppException('ASSEMBLY_NOTE_REQUIRED')
    }
    const faultyLine = await findOne('SELECT * FROM order_detail WHERE order_id = ? AND order_detail_id = ?', [orderId, request.orderDetailId])
    if (faultyLine === null || faultyLine.fulfillment === 'TO_ORDER') {
      throw new AppException('ASSEMBLY_ISSUE_INVALID')
    }
    const quantity = request.quantity
    if (quantity === null || quantity < 1 || quantity > faultyLine.quantity) {
      throw new AppException('ASSEMBLY_ISSUE_INVALID')
    }

    const replacement = await copyLine(orderId, faultyLine, quantity, 0, 'TO_ORDER')
    await createProcurement(orderId, replacement, ('Thay linh kiện lỗi: ' + note).substring(0, 1000))
    const historyNote = 'Thợ báo lỗi linh kiện ' + faultyLine.name + ' x' + quantity + ': ' + note
    await changeStatus(order, 'WAITING_STOCK', actor, historyNote.substring(0, 255))
    return await getJob(orderId)
  })
}
