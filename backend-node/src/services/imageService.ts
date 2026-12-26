import { findOne } from '../db.ts'

export async function getFirstImageUrl(productId: number | null): Promise<string | null> {
  if (productId === null) {
    return null
  }
  const image = await findOne('SELECT img_url FROM images WHERE product_id = ? ORDER BY image_id ASC LIMIT 1', [productId])
  return image === null ? null : image.img_url
}
