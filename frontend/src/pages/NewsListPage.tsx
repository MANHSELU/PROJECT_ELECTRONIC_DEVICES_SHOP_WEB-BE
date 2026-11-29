import { useState } from 'react'
import NewsCard from '../components/NewsCard'
import Reveal from '../components/Reveal'
import SectionTitle from '../components/SectionTitle'
import { NEWS_ARTICLES, NEWS_TAGS } from '../config/news'
import type { NewsArticle } from '../config/news'

const ALL_TAG = 'Tất cả'

function filterArticles(tag: string): NewsArticle[] {
  if (tag === ALL_TAG) {
    return NEWS_ARTICLES
  }
  const result: NewsArticle[] = []
  for (const article of NEWS_ARTICLES) {
    if (article.tag === tag) {
      result.push(article)
    }
  }
  return result
}

export default function NewsListPage() {
  const [tag, setTag] = useState<string>(ALL_TAG)
  const tabs = [ALL_TAG, ...NEWS_TAGS]
  const articles = filterArticles(tag)

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <SectionTitle title="Tin tức" subtitle="Hướng dẫn chọn linh kiện, khuyến mãi và tin công nghệ mới" />

      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Chủ đề tin tức">
        {tabs.map((item) => {
          let tabClass = 'notch-sm border border-line px-4 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-ink hover:border-accent hover:text-accent'
          if (item === tag) {
            tabClass = 'notch-sm border border-accent bg-soft px-4 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-accent'
          }
          return (
            <button key={item} type="button" role="tab" aria-selected={item === tag} onClick={() => setTag(item)} className={tabClass}>
              {item}
            </button>
          )
        })}
      </div>

      {articles.length === 0 && <p className="text-sm text-muted">Chưa có bài viết nào trong chủ đề này.</p>}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article, index) => (
          <Reveal key={article.slug} delay={index * 60}>
            <NewsCard article={article} />
          </Reveal>
        ))}
      </div>
    </div>
  )
}
