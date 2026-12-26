import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import { getUnitPrice } from '../utils/price.ts'
import type { Tier } from '../utils/price.ts'
import { getFirstImageUrl } from './imageService.ts'

async function findProduct(productId: number): Promise<Row> {
  const product = await findOne('SELECT * FROM products WHERE product_id = ?', [productId])
  if (product === null) {
    throw new AppException('PRODUCT_NOT_EXISTED')
  }
  return product
}

async function findCartLine(userId: number, productId: number): Promise<Row | null> {
  return await findOne('SELECT * FROM shopping_cart WHERE user_id = ? AND product_id = ?', [userId, productId])
}

async function findOwnCartItem(userId: number, cartItemId: number): Promise<Row> {
  const cart = await findOne('SELECT * FROM shopping_cart WHERE cart_id = ? AND user_id = ?', [cartItemId, userId])
  if (cart === null) {
    throw new AppException('CART_ITEM_NOT_FOUND')
  }
  return cart
}

function checkQuantity(quantity: number): void {
  if (quantity < 1) {
    throw new AppException('CART_QUANTITY_INVALID')
  }
}

function checkStock(product: Row, quantity: number): void {
  if (quantity > product.quantity) {
    throw new AppException('CART_QUANTITY_EXCEEDS_STOCK')
  }
}

async function toItemDTO(cart: Row) {
  const product = await findProduct(cart.product_id)
  const tiers = (await findAll('SELECT min_qty, unit_price FROM price_tier WHERE product_id = ? ORDER BY min_qty ASC', [cart.product_id])) as Tier[]
  const unitPrice = getUnitPrice(product.product_price, cart.quantity, tiers)
  return {
    priceTiers: tiers.map((tier) => ({ minQty: tier.min_qty, unitPrice: tier.unit_price })),
    minOrderQty: product.min_order_qty,
    cartItemId: cart.cart_id,
    productId: product.product_id,
    name: product.product_name,
    unitPrice: unitPrice,
    thumbnail: await getFirstImageUrl(product.product_id),
    quantity: cart.quantity,
    lineTotal: unitPrice * cart.quantity,
    stockQuantity: product.quantity,
    available: product.quantity > 0,
  }
}

export async function getCart(userId: number) {
  const carts = await findAll('SELECT * FROM shopping_cart WHERE user_id = ?', [userId])
  const items = []
  let totalPrice = 0
  let totalItems = 0
  for (const cart of carts) {
    const item = await toItemDTO(cart)
    items.push(item)
    totalPrice += item.lineTotal
    totalItems += item.quantity
  }
  return { items: items, totalPrice: totalPrice, totalItems: totalItems }
}

export async function addItem(userId: number, productId: number, quantity: number): Promise<void> {
  checkQuantity(quantity)
  await transaction(async () => {
    const product = await findProduct(productId)
    const cart = await findCartLine(userId, productId)
    if (cart !== null) {
      const newQuantity = cart.quantity + quantity
      checkStock(product, newQuantity)
      await execute('UPDATE shopping_cart SET quantity = ? WHERE cart_id = ?', [newQuantity, cart.cart_id])
      return
    }
    const firstQuantity = Math.max(quantity, product.min_order_qty)
    checkStock(product, firstQuantity)
    await insert('shopping_cart', { user_id: userId, product_id: productId, quantity: firstQuantity, date_add: now() })
  })
}

export async function addOneToCart(userId: number, productId: number): Promise<void> {
  await findProduct(productId)
  const cart = await findCartLine(userId, productId)
  if (cart !== null) {
    await execute('UPDATE shopping_cart SET quantity = quantity + 1 WHERE cart_id = ?', [cart.cart_id])
    return
  }
  await insert('shopping_cart', { user_id: userId, product_id: productId, quantity: 1, date_add: now() })
}

export async function updateItem(userId: number, cartItemId: number, quantity: number): Promise<void> {
  checkQuantity(quantity)
  const cart = await findOwnCartItem(userId, cartItemId)
  const product = await findProduct(cart.product_id)
  if (quantity < product.min_order_qty) {
    throw new AppException('CART_BELOW_MIN_ORDER')
  }
  checkStock(product, quantity)
  await execute('UPDATE shopping_cart SET quantity = ? WHERE cart_id = ?', [quantity, cartItemId])
}

export async function removeItem(userId: number, cartItemId: number): Promise<void> {
  await findOwnCartItem(userId, cartItemId)
  await execute('DELETE FROM shopping_cart WHERE cart_id = ?', [cartItemId])
}

export async function clearCart(userId: number): Promise<void> {
  await execute('DELETE FROM shopping_cart WHERE user_id = ?', [userId])
}
