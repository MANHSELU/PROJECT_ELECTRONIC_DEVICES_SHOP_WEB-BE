import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createOrderWithStatus, createProduct, createUser, db, expectStatus, get, patch, post, remove, useApi } from './helpers.ts'

useApi()

let member: Row
let other: Row
let admin: Row
let product: Row
let reviewUrl: string

beforeEach(async () => {
  member = await createUser('member@test.com', 'MEMBER')
  other = await createUser('other@test.com', 'MEMBER')
  admin = await createUser('admin@test.com', 'ADMIN')
  product = await createProduct('ESP32', 'ESP-001', await createCategory('MCU'), 100000, 50)
  reviewUrl = '/api/products/' + product.product_id + '/reviews'
})

async function createReview(user: Row, rating: number): Promise<number> {
  const result = await post(reviewUrl, user, { rating: rating, comment: 'Tot' })
  expectStatus(result, 201)
  return result.body.reviewId
}

async function countReviews(): Promise<number> {
  return (await db.findAll('SELECT review_id FROM reviews')).length
}

test('chưa mua thì không được đánh giá', async () => {
  expectStatus(await post(reviewUrl, member, { rating: 5, comment: 'Tot' }), 400, 7001)
})

test('chưa nhận hàng thì không được đánh giá', async () => {
  await createOrderWithStatus(member, product, 1, 'SHIPPING')
  expectStatus(await post(reviewUrl, member, { rating: 5, comment: 'Tot' }), 400)
})

test('nhận hàng rồi thì đánh giá được', async () => {
  await createOrderWithStatus(member, product, 1, 'DELIVERED')
  const result = await post(reviewUrl, member, { rating: 4, comment: 'Hang tot' })
  expectStatus(result, 201)
  assert.equal(result.body.rating, 4)
  assert.equal(result.body.comment, 'Hang tot')
})

test('mỗi sản phẩm chỉ đánh giá một lần', async () => {
  await createOrderWithStatus(member, product, 1, 'DELIVERED')
  await createReview(member, 5)
  expectStatus(await post(reviewUrl, member, { rating: 3, comment: 'Lan hai' }), 400, 7002)
})

test('số sao phải từ 1 đến 5', async () => {
  await createOrderWithStatus(member, product, 1, 'DELIVERED')
  expectStatus(await post(reviewUrl, member, { rating: 0, comment: 'x' }), 400)
  expectStatus(await post(reviewUrl, member, { rating: 6, comment: 'x' }), 400)
})

test('danh sách đánh giá công khai và có điểm trung bình', async () => {
  await createOrderWithStatus(member, product, 1, 'DELIVERED')
  await createOrderWithStatus(other, product, 1, 'DELIVERED')
  await createReview(member, 5)
  await createReview(other, 4)
  const result = await get(reviewUrl, null)
  expectStatus(result, 200)
  assert.equal(result.body.reviewCount, 2)
  assert.equal(result.body.averageRating, 4.5)
  assert.equal(result.body.items.length, 2)
})

test('đánh giá của sản phẩm không có trả 400', async () => {
  expectStatus(await get('/api/products/99999/reviews', null), 400)
})

test('chủ đánh giá sửa được', async () => {
  await createOrderWithStatus(member, product, 1, 'DELIVERED')
  const reviewId = await createReview(member, 5)
  const result = await patch('/api/reviews/' + reviewId, member, { rating: 2, comment: 'Doi y' })
  expectStatus(result, 200)
  assert.equal(result.body.rating, 2)
  assert.equal(result.body.comment, 'Doi y')
})

test('người khác không sửa hoặc xóa được', async () => {
  await createOrderWithStatus(member, product, 1, 'DELIVERED')
  const reviewId = await createReview(member, 5)
  expectStatus(await patch('/api/reviews/' + reviewId, other, { rating: 1, comment: 'Xau' }), 403)
  expectStatus(await remove('/api/reviews/' + reviewId, other), 403)
  assert.equal(await countReviews(), 1)
})

test('chủ đánh giá xóa được', async () => {
  await createOrderWithStatus(member, product, 1, 'DELIVERED')
  const reviewId = await createReview(member, 5)
  expectStatus(await remove('/api/reviews/' + reviewId, member), 204)
  assert.equal(await countReviews(), 0)
})

test('sửa đánh giá không có trả 404', async () => {
  expectStatus(await patch('/api/reviews/99999', member, { rating: 3, comment: 'x' }), 404)
})

test('admin xem và xóa được mọi đánh giá', async () => {
  await createOrderWithStatus(member, product, 1, 'DELIVERED')
  const reviewId = await createReview(member, 5)
  const list = await get('/api/admin/reviews', admin)
  expectStatus(list, 200)
  assert.equal(list.body.totalElements, 1)
  expectStatus(await remove('/api/admin/reviews/' + reviewId, admin), 204)
  assert.equal(await countReviews(), 0)
  expectStatus(await get('/api/admin/reviews', member), 403)
})

test('bấm yêu thích lần đầu thêm, lần hai bỏ', async () => {
  const url = '/api/favourites/' + product.product_id
  const added = await post(url, member)
  expectStatus(added, 200)
  assert.equal(added.body.favourite, true)
  assert.equal((await get('/api/favourites', member)).body.length, 1)
  assert.equal((await post(url, member)).body.favourite, false)
  assert.equal((await get('/api/favourites', member)).body.length, 0)
})

test('yêu thích của mỗi người riêng nhau', async () => {
  await post('/api/favourites/' + product.product_id, member)
  assert.equal((await get('/api/favourites', other)).body.length, 0)
})

test('yêu thích sản phẩm không có bị từ chối', async () => {
  expectStatus(await post('/api/favourites/99999', member), 400)
})

test('yêu thích cần đăng nhập', async () => {
  expectStatus(await get('/api/favourites', null), 401)
})
