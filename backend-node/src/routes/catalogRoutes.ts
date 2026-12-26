import { Router } from 'express'
import type { Request } from 'express'
import { getProductDetail, getTopProducts, searchProducts } from '../services/productCatalogService.ts'
import { intQueryOrNull } from '../utils/bodyValues.ts'
import { booleanQuery, idParam, intQuery, numberQuery, textQuery } from '../utils/params.ts'

const ATTRIBUTE_PREFIX = 'attr.'

export const catalogRoutes = Router()

function readManufacturers(req: Request): string[] {
  const value = req.query.manufacturer
  if (Array.isArray(value)) {
    return value.map(String)
  }
  if (value === undefined || value === '') {
    return []
  }
  return String(value)
    .split(',')
    .map((name) => name.trim())
}

function readAttributes(req: Request) {
  const attributes = []
  for (const paramName of Object.keys(req.query)) {
    const name = paramName.substring(ATTRIBUTE_PREFIX.length)
    if (paramName.startsWith(ATTRIBUTE_PREFIX) && name !== '') {
      const value = req.query[paramName]
      const values = Array.isArray(value) ? value.map(String) : [String(value)]
      attributes.push({ name: name, values: values })
    }
  }
  return attributes
}

catalogRoutes.get('/api/products', async (req, res) => {
  const search = {
    keyword: textQuery(req, 'keyword'),
    categoryId: intQueryOrNull(req, 'categoryId'),
    manufacturers: readManufacturers(req),
    minPrice: numberQuery(req, 'minPrice'),
    maxPrice: numberQuery(req, 'maxPrice'),
    inStock: booleanQuery(req, 'inStock'),
    attributes: readAttributes(req),
    sort: textQuery(req, 'sort') || 'newest',
    page: intQuery(req, 'page', 0),
    size: intQuery(req, 'size', 12),
  }
  res.json(await searchProducts(search))
})

catalogRoutes.get('/api/products/top', async (req, res) => {
  res.json(await getTopProducts())
})

catalogRoutes.get('/api/products/:id', async (req, res) => {
  res.json(await getProductDetail(idParam(req)))
})
