import { findAll, findOne } from '../db.ts'
import { collectWithDescendants } from './categoryService.ts'

interface FilterValue {
  value: string
  count: number
}

interface AttributeFilter {
  name: string
  values: FilterValue[]
}

async function getManufacturers(categoryIds: number[]): Promise<FilterValue[]> {
  const rows = await findAll(
    'SELECT manufacturer, COUNT(*) AS total FROM products WHERE is_active = true AND manufacturer IS NOT NULL AND category_id IN (?)' +
      ' GROUP BY manufacturer ORDER BY manufacturer ASC',
    [categoryIds],
  )
  return rows.map((row) => ({ value: row.manufacturer, count: row.total }))
}

async function getAttributes(categoryIds: number[]): Promise<AttributeFilter[]> {
  const rows = await findAll(
    'SELECT a.attr_name, a.attr_value, COUNT(*) AS total FROM product_attribute a JOIN products p ON p.product_id = a.product_id' +
      ' WHERE p.is_active = true AND p.category_id IN (?)' +
      ' GROUP BY a.attr_name, a.attr_value ORDER BY a.attr_name ASC, a.attr_value ASC',
    [categoryIds],
  )
  const attributes: AttributeFilter[] = []
  for (const row of rows) {
    let attribute = attributes.find((item) => item.name === row.attr_name)
    if (attribute === undefined) {
      attribute = { name: row.attr_name, values: [] }
      attributes.push(attribute)
    }
    attribute.values.push({ value: row.attr_value, count: row.total })
  }
  return attributes.filter((attribute) => attribute.values.length >= 2)
}

export async function getFilters(categoryId: number) {
  const categoryIds = await collectWithDescendants(categoryId)
  const price = await findOne('SELECT MIN(product_price) AS min_price, MAX(product_price) AS max_price FROM products WHERE is_active = true AND category_id IN (?)', [
    categoryIds,
  ])
  return {
    manufacturers: await getManufacturers(categoryIds),
    priceRange: { min: price?.min_price ?? null, max: price?.max_price ?? null },
    attributes: await getAttributes(categoryIds),
  }
}
