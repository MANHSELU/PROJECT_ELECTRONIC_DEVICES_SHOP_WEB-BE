import { execute, findAll, findOne, insert } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { booleanBody, dateBody, textBody } from '../utils/bodyValues.ts'
import { addDays, now, toDateTimeText, today } from '../utils/dates.ts'
import { isBlank } from '../utils/inputRules.ts'
import { normalizePhone } from '../utils/phone.ts'
import { getShownQuoteStatus, isRevenueOrder } from '../utils/revenue.ts'
import { timeText } from '../utils/timeText.ts'

const MAX_PAGE_SIZE = 100
const MAX_NOTE_LENGTH = 2000
const QUOTE_EXPIRE_DAYS = 3

interface CustomerGroup {
  key: string
  name: string | null
  phone: string | null
  email: string | null
  user: Row | null
  orders: Row[]
  quotes: Row[]
}

type Groups = Map<string, CustomerGroup>

const NOTE_SQL = `SELECT n.*, u.user_name AS creator_name, u.email AS creator_email
  FROM customer_note n LEFT JOIN users u ON u.user_id = n.created_by`

function getUserKey(user: Row): string {
  const phone = normalizePhone(user.phone)
  if (phone === '') {
    return 'u' + user.user_id
  }
  return phone
}

function getOrderPhone(order: Row): string {
  const phone = normalizePhone(order.customer_phone)
  if (phone === '') {
    return normalizePhone(order.receiver_phone)
  }
  return phone
}

function createGroup(groups: Groups, key: string): CustomerGroup {
  const group: CustomerGroup = { key: key, name: null, phone: null, email: null, user: null, orders: [], quotes: [] }
  groups.set(key, group)
  return group
}

function getUserGroup(groups: Groups, user: Row): CustomerGroup {
  const key = getUserKey(user)
  const group = groups.get(key) ?? createGroup(groups, key)
  if (group.user === null) {
    group.user = user
    group.name = user.user_name
    group.email = user.email
    if (!key.startsWith('u')) {
      group.phone = key
    }
  }
  return group
}

function getPhoneGroup(groups: Groups, phone: string, name: string | null): CustomerGroup {
  let group = groups.get(phone)
  if (group === undefined) {
    group = createGroup(groups, phone)
    group.phone = phone
  }
  if (isBlank(group.name) && !isBlank(name)) {
    group.name = name
  }
  return group
}

function addOrder(groups: Groups, users: Map<number, Row>, order: Row): void {
  const user = users.get(order.user_id)
  if (user !== undefined) {
    getUserGroup(groups, user).orders.push(order)
    return
  }
  const phone = getOrderPhone(order)
  if (phone === '') {
    return
  }
  let name = order.customer_name
  if (isBlank(name)) {
    name = order.receiver_name
  }
  getPhoneGroup(groups, phone, name).orders.push(order)
}

function addQuote(groups: Groups, users: Map<number, Row>, quote: Row): void {
  const user = users.get(quote.customer_id)
  if (user !== undefined) {
    getUserGroup(groups, user).quotes.push(quote)
    return
  }
  const phone = normalizePhone(quote.customer_phone)
  if (phone !== '') {
    getPhoneGroup(groups, phone, quote.customer_name).quotes.push(quote)
  }
}

async function buildGroups(): Promise<Groups> {
  const groups: Groups = new Map()
  const users = new Map<number, Row>()
  const userRows = await findAll('SELECT user_id, user_name, email, phone, role FROM users ORDER BY user_id DESC')
  for (const user of userRows) {
    users.set(user.user_id, user)
    if (user.role === 'MEMBER') {
      getUserGroup(groups, user)
    }
  }
  const orders = await findAll('SELECT * FROM orders ORDER BY order_id DESC')
  for (const order of orders) {
    addOrder(groups, users, order)
  }
  const quotes = await findAll('SELECT * FROM quote ORDER BY quote_id DESC')
  for (const quote of quotes) {
    addQuote(groups, users, quote)
  }
  return groups
}

function normalizeKey(key: string): string {
  const text = key.trim()
  if (text.startsWith('u')) {
    return text
  }
  return normalizePhone(text)
}

async function findGroupByUserKey(groups: Groups, userKey: string): Promise<CustomerGroup | null> {
  const idText = userKey.substring(1)
  if (!/^[+-]?\d{1,10}$/.test(idText)) {
    return null
  }
  const user = await findOne('SELECT user_id, phone FROM users WHERE user_id = ?', [Number(idText)])
  if (user === null) {
    return null
  }
  return groups.get(getUserKey(user)) ?? null
}

function findGroupByContactPhone(groups: Groups, phone: string): CustomerGroup | null {
  for (const group of groups.values()) {
    for (const order of group.orders) {
      if (getOrderPhone(order) === phone) {
        return group
      }
    }
    for (const quote of group.quotes) {
      if (normalizePhone(quote.customer_phone) === phone) {
        return group
      }
    }
  }
  return null
}

async function findGroup(key: string): Promise<CustomerGroup> {
  const normalizedKey = normalizeKey(key)
  const groups = await buildGroups()
  let group = groups.get(normalizedKey) ?? null
  if (group === null && normalizedKey.startsWith('u')) {
    group = await findGroupByUserKey(groups, normalizedKey)
  }
  if (group === null && normalizedKey !== '') {
    group = findGroupByContactPhone(groups, normalizedKey)
  }
  if (group === null) {
    throw new AppException('CUSTOMER_PROFILE_NOT_FOUND')
  }
  return group
}

function getOrderTime(order: Row): string | null {
  return order.created_at ?? order.order_date
}

function findOrderTimes(group: CustomerGroup) {
  let first: string | null = null
  let last: string | null = null
  for (const order of group.orders) {
    const time = getOrderTime(order)
    if (time === null) {
      continue
    }
    if (first === null || time < first) {
      first = time
    }
    if (last === null || time > last) {
      last = time
    }
  }
  return { first: timeText(first), last: timeText(last) }
}

function countOrders(group: CustomerGroup) {
  const result = { active: 0, cancelled: 0, revenue: 0, totalSpent: 0 }
  for (const order of group.orders) {
    if (order.status === 'CANCELLED') {
      result.cancelled++
    } else {
      result.active++
    }
    if (isRevenueOrder(order)) {
      result.revenue++
      result.totalSpent += order.total_price ?? 0
    }
  }
  return result
}

function countOpenQuotes(group: CustomerGroup): number {
  const time = now()
  let count = 0
  for (const quote of group.quotes) {
    const status = getShownQuoteStatus(quote, time)
    if (status === 'DRAFT' || status === 'SENT') {
      count++
    }
  }
  return count
}

function toSummary(group: CustomerGroup) {
  const counts = countOrders(group)
  return {
    key: group.key,
    name: group.name,
    phone: group.phone,
    email: group.email,
    hasAccount: group.user !== null,
    userId: group.user === null ? null : group.user.user_id,
    orderCount: counts.active,
    totalSpent: counts.totalSpent,
    lastOrderAt: findOrderTimes(group).last,
    openQuoteCount: countOpenQuotes(group),
  }
}

type Summary = ReturnType<typeof toSummary>

function toStats(group: CustomerGroup) {
  const counts = countOrders(group)
  const times = findOrderTimes(group)
  let averageOrderValue = 0
  if (counts.revenue > 0) {
    averageOrderValue = Math.round(counts.totalSpent / counts.revenue)
  }
  return {
    orderCount: counts.active,
    totalSpent: counts.totalSpent,
    averageOrderValue: averageOrderValue,
    firstOrderAt: times.first,
    lastOrderAt: times.last,
    cancelledCount: counts.cancelled,
  }
}

function toOrderItem(order: Row) {
  const total = order.total_price ?? 0
  let remaining = 0
  if (order.payment_status !== 'PAID') {
    remaining = Math.max(total - (order.deposit_amount ?? 0), 0)
  }
  return {
    id: order.order_id,
    code: order.order_code,
    createdAt: timeText(getOrderTime(order)),
    status: order.status,
    source: order.source ?? 'WEB',
    total: total,
    remaining: remaining,
  }
}

function toQuoteItem(quote: Row) {
  return {
    id: quote.quote_id,
    code: quote.quote_code,
    createdAt: timeText(quote.created_at),
    status: getShownQuoteStatus(quote, now()),
    total: quote.subtotal,
    validUntil: timeText(quote.valid_until),
  }
}

function toNoteDTO(note: Row) {
  return {
    id: note.note_id,
    customerKey: note.customer_key,
    content: note.content,
    followUpDate: note.follow_up_date,
    done: note.done,
    createdById: note.created_by,
    createdByName: note.creator_name,
    createdByEmail: note.creator_email,
    createdAt: timeText(note.created_at),
  }
}

async function findNote(id: number): Promise<Row> {
  const note = await findOne(NOTE_SQL + ' WHERE n.note_id = ?', [id])
  if (note === null) {
    throw new AppException('CUSTOMER_NOTE_NOT_FOUND')
  }
  return note
}

function matchesKeyword(summary: Summary, keyword: string | null): boolean {
  if (keyword === null || isBlank(keyword)) {
    return true
  }
  const text = keyword.trim().toLowerCase()
  if (summary.name !== null && summary.name.toLowerCase().includes(text)) {
    return true
  }
  if (summary.email !== null && summary.email.toLowerCase().includes(text)) {
    return true
  }
  const phoneText = normalizePhone(text)
  if (phoneText === '' || summary.phone === null) {
    return false
  }
  return summary.phone.includes(phoneText)
}

function compareText(first: string, second: string): number {
  if (first === second) {
    return 0
  }
  return first < second ? -1 : 1
}

function compareByRecent(first: Summary, second: Summary): number {
  if (first.lastOrderAt === null && second.lastOrderAt === null) {
    return compareText((first.name ?? '').toLowerCase(), (second.name ?? '').toLowerCase())
  }
  if (first.lastOrderAt === null) {
    return 1
  }
  if (second.lastOrderAt === null) {
    return -1
  }
  return compareText(second.lastOrderAt, first.lastOrderAt)
}

function compareBySpent(first: Summary, second: Summary): number {
  if (first.totalSpent !== second.totalSpent) {
    return second.totalSpent - first.totalSpent
  }
  return compareByRecent(first, second)
}

export async function searchProfiles(keyword: string | null, sort: string | null, page: number, size: number) {
  if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
    throw new AppException('CUSTOMER_PROFILE_PAGING_INVALID')
  }
  let sortType = 'recent'
  if (sort !== null && !isBlank(sort)) {
    sortType = sort.trim()
  }
  if (sortType !== 'recent' && sortType !== 'spent') {
    throw new AppException('CUSTOMER_PROFILE_SORT_INVALID')
  }
  const matched: Summary[] = []
  const groups = await buildGroups()
  for (const group of groups.values()) {
    const summary = toSummary(group)
    if (matchesKeyword(summary, keyword)) {
      matched.push(summary)
    }
  }
  if (sortType === 'spent') {
    matched.sort(compareBySpent)
  } else {
    matched.sort(compareByRecent)
  }
  return {
    items: matched.slice(page * size, page * size + size),
    page: page,
    size: size,
    totalElements: matched.length,
    totalPages: Math.ceil(matched.length / size),
  }
}

export async function getProfile(key: string) {
  const group = await findGroup(key)
  const notes = await findAll(NOTE_SQL + ' WHERE n.customer_key = ? ORDER BY n.created_at DESC, n.note_id DESC', [group.key])
  return {
    info: toSummary(group),
    stats: toStats(group),
    orders: group.orders.map(toOrderItem),
    quotes: group.quotes.map(toQuoteItem),
    notes: notes.map(toNoteDTO),
  }
}

export async function addNote(actor: Row, key: string, body: any) {
  const content = (textBody(body.content, 'content') ?? '').trim()
  const followUpDate = dateBody(body.followUpDate, 'followUpDate')
  if (content === '' || content.length > MAX_NOTE_LENGTH) {
    throw new AppException('CUSTOMER_NOTE_CONTENT_INVALID')
  }
  const group = await findGroup(key)
  const id = await insert('customer_note', {
    customer_key: group.key,
    content: content,
    follow_up_date: followUpDate,
    done: false,
    created_by: actor.user_id,
    created_at: now(),
  })
  return toNoteDTO(await findNote(id))
}

export async function updateNote(actor: Row, id: number, body: any) {
  const done = booleanBody(body.done, 'done')
  if (done === null) {
    throw new AppException('CUSTOMER_NOTE_DONE_REQUIRED')
  }
  const note = await findNote(id)
  if (note.created_by !== actor.user_id) {
    throw new AppException('CUSTOMER_NOTE_FORBIDDEN')
  }
  await execute('UPDATE customer_note SET done = ? WHERE note_id = ?', [done, id])
  note.done = done
  return toNoteDTO(note)
}

function toNoteFollowUp(note: Row, group: CustomerGroup | undefined) {
  return {
    type: 'NOTE',
    customerKey: note.customer_key as string | null,
    customerName: group === undefined ? null : group.name,
    phone: group === undefined ? null : group.phone,
    title: note.content as string,
    dueDate: note.follow_up_date as string,
    link: '/admin/customers/' + note.customer_key,
  }
}

function getQuoteKey(quote: Row): string | null {
  if (quote.customer_id !== null) {
    return getUserKey({ user_id: quote.customer_id, phone: quote.account_phone })
  }
  const phone = normalizePhone(quote.customer_phone)
  return phone === '' ? null : phone
}

function toQuoteFollowUp(quote: Row) {
  return {
    type: 'QUOTE',
    customerKey: getQuoteKey(quote),
    customerName: quote.customer_name as string | null,
    phone: quote.customer_phone as string | null,
    title: 'Báo giá ' + quote.quote_code + ' sắp hết hạn',
    dueDate: quote.valid_until.substring(0, 10) as string,
    link: '/admin/quotes/' + quote.quote_id,
  }
}

export async function getFollowUps(actor: Row) {
  let noteSql = 'SELECT * FROM customer_note WHERE done = false AND follow_up_date <= ?'
  let quoteSql = `SELECT q.*, c.phone AS account_phone FROM quote q LEFT JOIN users c ON c.user_id = q.customer_id
    WHERE q.status = 'SENT' AND q.valid_until >= ? AND q.valid_until <= ?`
  const noteParams: any[] = [today()]
  const quoteParams: any[] = [now(), toDateTimeText(addDays(new Date(), QUOTE_EXPIRE_DAYS))]
  if (actor.role !== 'ADMIN') {
    noteSql += ' AND created_by = ?'
    noteParams.push(actor.user_id)
    quoteSql += ' AND q.created_by = ?'
    quoteParams.push(actor.user_id)
  }
  const notes = await findAll(noteSql + ' ORDER BY follow_up_date ASC, note_id ASC', noteParams)
  const quotes = await findAll(quoteSql + ' ORDER BY q.valid_until ASC, q.quote_id ASC', quoteParams)
  const groups = await buildGroups()
  const result = []
  for (const note of notes) {
    result.push(toNoteFollowUp(note, groups.get(note.customer_key)))
  }
  for (const quote of quotes) {
    result.push(toQuoteFollowUp(quote))
  }
  result.sort((first, second) => compareText(first.dueDate, second.dueDate))
  return result
}
