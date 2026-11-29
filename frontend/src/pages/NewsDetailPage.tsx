import { Link, useParams } from 'react-router-dom'
import NewsCard from '../components/NewsCard'
import { NEWS_ARTICLES, findArticle, formatNewsDate } from '../config/news'
import type { NewsArticle } from '../config/news'
import ComingSoonPage from './ComingSoonPage'

const RELATED_LIMIT = 3

function relatedArticles(current: NewsArticle): NewsArticle[] {
  const result: NewsArticle[] = []
  for (const article of NEWS_ARTICLES) {
    if (article.slug !== current.slug && result.length < RELATED_LIMIT) {
      result.push(article)
    }
  }
  return result
}

export default function NewsDetailPage() {
  const { slug } = useParams()
  const article = findArticle(slug === undefined ? '' : slug)

  if (article === null) {
    return <ComingSoonPage title="Không tìm thấy bài viết" />
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link to="/tin-tuc" className="text-sm text-muted hover:text-accent">
        ← Quay lại Tin tức
      </Link>

      <article className="mx-auto mt-6 max-w-3xl">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-display font-semibold uppercase tracking-widest text-accent">{article.tag}</span>
          <span className="font-mono text-muted">{formatNewsDate(article.date)}</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-heading md:text-4xl">{article.title}</h1>
        <div className="mt-4 h-1 w-24 bg-brand-gradient" aria-hidden="true" />
        <p className="mt-6 text-lg text-muted">{article.excerpt}</p>
        <div className="mt-6 space-y-4 leading-relaxed text-ink">
          {article.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </article>

      <section className="mt-14">
        <h2 className="mb-5 font-display text-xl font-bold uppercase tracking-wide text-heading">Bài viết khác</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {relatedArticles(article).map((item) => (
            <NewsCard key={item.slug} article={item} />
          ))}
        </div>
      </section>
    </div>
  )
}
