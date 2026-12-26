import { execute, findAll, findOne, insert } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { getFirstImageUrl } from './imageService.ts'

export async function toggleFavourite(userId: number, productId: number) {
  const product = await findOne('SELECT product_id FROM products WHERE product_id = ?', [productId])
  if (product === null) {
    throw new AppException('PRODUCT_NOT_EXISTED')
  }
  const result = await execute('DELETE FROM favourite_products WHERE user_id = ? AND product_id = ?', [userId, productId])
  if (result.affectedRows > 0) {
    return { favourite: false }
  }
  await insert('favourite_products', { user_id: userId, product_id: productId })
  return { favourite: true }
}

export async function getFavourites(userId: number) {
  const products = await findAll(
    'SELECT p.* FROM favourite_products f JOIN products p ON p.product_id = f.product_id WHERE f.user_id = ? ORDER BY f.favourite_product_id DESC',
    [userId],
  )
  const items = []
  for (const product of products) {
    items.push({
      productId: product.product_id,
      sku: product.sku,
      name: product.product_name,
      price: product.product_price,
      thumbnail: await getFirstImageUrl(product.product_id),
      stockStatus: product.quantity <= 0 ? 'OUT_OF_STOCK' : 'IN_STOCK',
    })
  }
  return items
}
