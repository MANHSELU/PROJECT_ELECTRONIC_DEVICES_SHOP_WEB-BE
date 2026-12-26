import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { cancelQuote, createQuote, getQuote, listQuotes, sendQuote, updateQuote, viewQuote } from '../services/quoteService.ts'
import type { QuoteLineRequest, QuoteRequest } from '../services/quoteService.ts'
import { badParam, dateTimeBody, intBody, textBody } from '../utils/bodyValues.ts'
import { checkEnum, idParam, intQuery, numberBody, textQuery } from '../utils/params.ts'

export const quoteRoutes = Router()

const LINE_TYPES = ['STOCK', 'CUSTOM'] as const

function readLine(line: any): QuoteLineRequest | null {
  if (line === null) {
    return null
  }
  if (typeof line !== 'object') {
    throw badParam('Dòng báo giá không đúng định dạng')
  }
  return {
    lineType: (line.lineType ?? null) === null ? null : checkEnum(line.lineType, 'lineType', LINE_TYPES),
    productId: intBody(line.productId, 'productId'),
    name: textBody(line.name, 'name'),
    spec: textBody(line.spec, 'spec'),
    quantity: intBody(line.quantity, 'quantity'),
    unitPrice: numberBody(line.unitPrice, 'unitPrice'),
    warrantyMonths: intBody(line.warrantyMonths, 'warrantyMonths'),
    note: textBody(line.note, 'note'),
  }
}

function readLines(lines: unknown): (QuoteLineRequest | null)[] | null {
  if (lines === null || lines === undefined) {
    return null
  }
  if (!Array.isArray(lines)) {
    throw badParam('Danh sách dòng báo giá không đúng định dạng')
  }
  return lines.map(readLine)
}

function readQuote(body: any): QuoteRequest {
  return {
    customerId: intBody(body.customerId, 'customerId'),
    customerName: textBody(body.customerName, 'customerName'),
    customerPhone: textBody(body.customerPhone, 'customerPhone'),
    customerNote: textBody(body.customerNote, 'customerNote'),
    validUntil: dateTimeBody(body.validUntil, 'validUntil'),
    note: textBody(body.note, 'note'),
    lines: readLines(body.lines),
  }
}

quoteRoutes.get('/api/admin/quotes', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await listQuotes(textQuery(req, 'status'), textQuery(req, 'keyword'), intQuery(req, 'page', 0), intQuery(req, 'size', 20)))
})

quoteRoutes.get('/api/admin/quotes/:id', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getQuote(idParam(req)))
})

quoteRoutes.post('/api/admin/quotes', allow('SALE'), requireBody, async (req, res) => {
  res.status(201).json(await createQuote(req.user.email, readQuote(req.body)))
})

quoteRoutes.patch('/api/admin/quotes/:id', allow('SALE'), requireBody, async (req, res) => {
  res.json(await updateQuote(idParam(req), readQuote(req.body)))
})

quoteRoutes.post('/api/admin/quotes/:id/send', allow('SALE'), async (req, res) => {
  res.json(await sendQuote(idParam(req)))
})

quoteRoutes.post('/api/admin/quotes/:id/cancel', allow('SALE'), async (req, res) => {
  res.json(await cancelQuote(idParam(req)))
})

quoteRoutes.get('/api/quotes/view/:token', async (req, res) => {
  res.json(await viewQuote(req.params.token))
})
