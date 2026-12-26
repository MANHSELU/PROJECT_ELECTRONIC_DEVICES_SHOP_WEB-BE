import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { addItem, addOneToCart, clearCart, getCart, removeItem, updateItem } from '../services/cartService.ts'
import { intBody } from '../utils/bodyValues.ts'
import { idParam } from '../utils/params.ts'

export const cartRoutes = Router()

cartRoutes.get('/api/cart', allow('MEMBER'), async (req, res) => {
  res.json(await getCart(req.user.user_id))
})

cartRoutes.post('/api/cart/items', allow('MEMBER'), requireBody, async (req, res) => {
  const productId = intBody(req.body.productId, 'productId') ?? 0
  const quantity = intBody(req.body.quantity, 'quantity') ?? 0
  await addItem(req.user.user_id, productId, quantity)
  res.status(201).json({ message: 'Successfully added to cart' })
})

cartRoutes.patch('/api/cart/items/:id', allow('MEMBER'), requireBody, async (req, res) => {
  const quantity = intBody(req.body.quantity, 'quantity') ?? 0
  await updateItem(req.user.user_id, idParam(req), quantity)
  res.json({ message: 'Cart item updated' })
})

cartRoutes.delete('/api/cart/items/:id', allow('MEMBER'), async (req, res) => {
  await removeItem(req.user.user_id, idParam(req))
  res.json({ message: 'Cart item removed' })
})

cartRoutes.delete('/api/cart', allow('MEMBER'), async (req, res) => {
  await clearCart(req.user.user_id)
  res.json({ message: 'Cart cleared' })
})

cartRoutes.post('/api/addToCart', allow('MEMBER'), requireBody, async (req, res) => {
  await addOneToCart(req.user.user_id, intBody(req.body.product_id, 'product_id') ?? 0)
  res.status(201).json({ message: 'Successfully added to cart' })
})
