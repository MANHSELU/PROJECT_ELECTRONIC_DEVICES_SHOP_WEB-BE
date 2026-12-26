import { execute, findOne, insert, pool, transaction } from '../src/db.ts'
import { config } from '../src/config.ts'
import { toSlug } from '../src/services/categoryService.ts'
import { now } from '../src/utils/dates.ts'
import { hashPassword } from '../src/utils/password.ts'
import { CATEGORIES, PART_GROUPS, PRODUCTS, SUPPLIERS, USERS } from './seedData.ts'
import type { SeedPart, SeedProduct } from './seedData.ts'

const IMAGE_URL = 'https://placehold.co/600x600?text='

async function countRows(table: string): Promise<number> {
  const row = await findOne('SELECT COUNT(*) AS total FROM ??', [table])
  return row?.total ?? 0
}

async function addImage(productId: number, text: string): Promise<void> {
  await insert('images', { product_id: productId, img_url: IMAGE_URL + text })
}

async function addAttributes(productId: number, attributes: string[][]): Promise<void> {
  for (let i = 0; i < attributes.length; i++) {
    await insert('product_attribute', {
      product_id: productId,
      attr_name: attributes[i][0],
      attr_value: attributes[i][1],
      sort_order: i + 1,
    })
  }
}

async function addProduct(categoryId: number, product: SeedProduct): Promise<void> {
  const id = await insert('products', {
    category_id: categoryId,
    sku: product.sku,
    product_name: product.name,
    part_number: product.partNumber,
    manufacturer: product.manufacturer,
    package_type: product.packageType,
    datasheet_url: product.datasheetUrl,
    product_price: product.price,
    quantity: product.quantity,
    sold_count: product.soldCount,
    description: product.description,
    min_order_qty: 1,
    is_active: true,
    created_at: now(),
  })
  await addImage(id, product.sku + '-1')
  await addImage(id, product.sku + '-2')
  await addAttributes(id, product.attributes)
}

async function addPart(categoryId: number, part: SeedPart): Promise<void> {
  const existing = await findOne('SELECT product_id FROM products WHERE sku = ?', [part.sku])
  if (existing !== null) {
    return
  }
  const id = await insert('products', {
    category_id: categoryId,
    sku: part.sku,
    product_name: part.name,
    part_number: part.sku,
    manufacturer: part.manufacturer,
    product_price: part.price,
    quantity: part.quantity,
    sold_count: 0,
    description: part.description,
    min_order_qty: 1,
    is_active: true,
    created_at: now(),
  })
  await addImage(id, part.sku)
  await addAttributes(id, part.attributes)
}

async function addCategory(name: string, parentId: number | null, sortOrder: number): Promise<number> {
  return await insert('category', { category_name: name, slug: toSlug(name), parent_id: parentId, sort_order: sortOrder })
}

async function seedProducts(): Promise<void> {
  if ((await countRows('category')) > 0) {
    return
  }
  const categoryIds = new Map<string, number>()
  for (let i = 0; i < CATEGORIES.length; i++) {
    const parentId = await addCategory(CATEGORIES[i].name, null, i + 1)
    const children = CATEGORIES[i].children
    for (let j = 0; j < children.length; j++) {
      categoryIds.set(children[j], await addCategory(children[j], parentId, j + 1))
    }
  }
  for (const product of PRODUCTS) {
    const categoryId = categoryIds.get(product.category)
    if (categoryId === undefined) {
      throw new Error('Không có danh mục ' + product.category)
    }
    await addProduct(categoryId, product)
  }
}

async function createUniqueSlug(name: string): Promise<string> {
  const baseSlug = toSlug(name)
  let slug = baseSlug
  let number = 2
  while ((await findOne('SELECT category_id FROM category WHERE slug = ?', [slug])) !== null) {
    slug = baseSlug + '-' + number
    number++
  }
  return slug
}

async function seedPcParts(): Promise<void> {
  for (const group of PART_GROUPS) {
    const existing = await findOne('SELECT category_id FROM category WHERE build_slot = ? LIMIT 1', [group.slot])
    if (existing !== null) {
      continue
    }
    const categoryId = await insert('category', {
      category_name: group.name,
      slug: await createUniqueSlug(group.name),
      sort_order: group.sortOrder,
      build_slot: group.slot,
    })
    for (const part of group.parts) {
      await addPart(categoryId, part)
    }
  }
}

async function seedWarrantyMonths(): Promise<void> {
  await execute(
    `UPDATE products p JOIN category c ON c.category_id = p.category_id
     SET p.warranty_months = IF(c.build_slot IN ('CASE', 'COOLER'), 12, 36)
     WHERE p.warranty_months IS NULL AND p.sku LIKE BINARY 'PC-%' AND c.build_slot IS NOT NULL`,
  )
}

async function seedUsers(): Promise<void> {
  for (const user of USERS) {
    const existing = await findOne('SELECT user_id FROM users WHERE email = ? LIMIT 1', [user.email])
    if (existing !== null) {
      continue
    }
    await insert('users', {
      user_name: user.name,
      email: user.email,
      password: await hashPassword(user.password),
      role: user.role,
      is_account_enabled: true,
      status: 'ACTIVE',
      phone: '0900000000',
      address: '1 Demo Street, Ho Chi Minh City',
      otp_attempts: 0,
    })
  }
}

async function seedSuppliers(): Promise<void> {
  if ((await countRows('supplier')) > 0) {
    return
  }
  for (const supplier of SUPPLIERS) {
    await insert('supplier', { ...supplier, is_active: true, created_at: now() })
  }
}

try {
  await transaction(async () => {
    await seedProducts()
    await seedPcParts()
    await seedWarrantyMonths()
    await seedUsers()
    await seedSuppliers()
  })
  console.log('Đã nạp xong dữ liệu mẫu vào ' + config.db.name)
} finally {
  await pool.end()
}
