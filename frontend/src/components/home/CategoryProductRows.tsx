import type { CategoryNode } from '../../types/product'
import SectionTitle from '../SectionTitle'
import CategoryProductRow from './CategoryProductRow'

const MAX_ROWS = 3

export default function CategoryProductRows({ categories }: { categories: CategoryNode[] }) {
  if (categories.length === 0) {
    return null
  }

  const firstCategories: CategoryNode[] = []
  for (let i = 0; i < categories.length && i < MAX_ROWS; i++) {
    firstCategories.push(categories[i])
  }

  return (
    <section>
      <SectionTitle title="Sản phẩm theo danh mục" subtitle="Những món bán chạy nhất trong từng nhóm linh kiện" />
      <div className="space-y-10">
        {firstCategories.map((category) => (
          <CategoryProductRow key={category.id} category={category} />
        ))}
      </div>
    </section>
  )
}
