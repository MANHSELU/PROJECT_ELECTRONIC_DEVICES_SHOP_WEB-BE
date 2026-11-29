import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getPublicSettings } from '../api/settings'
import { POLICIES, findPolicy } from '../config/policies'
import { formatPrice } from '../utils/formatPrice'
import ComingSoonPage from './ComingSoonPage'

function fillSettings(text: string, shippingFee: number | null, freeShipThreshold: number | null): string {
  let result = text
  if (shippingFee !== null) {
    result = result.replace('{shippingFee}', formatPrice(shippingFee))
  }
  if (freeShipThreshold !== null) {
    result = result.replace('{freeShipThreshold}', formatPrice(freeShipThreshold))
  }
  result = result.replace('{shippingFee}', 'theo bảng phí hiện hành')
  result = result.replace('{freeShipThreshold}', 'mức quy định')
  return result
}

export default function PolicyPage() {
  const { slug } = useParams()
  const [shippingFee, setShippingFee] = useState<number | null>(null)
  const [freeShipThreshold, setFreeShipThreshold] = useState<number | null>(null)

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await getPublicSettings()
        setShippingFee(data.shippingFee)
        setFreeShipThreshold(data.freeShipThreshold)
      } catch (error) {
        setShippingFee(null)
      }
    }
    loadSettings()
  }, [])

  const policy = findPolicy(slug === undefined ? '' : slug)
  if (policy === null) {
    return <ComingSoonPage title="Không tìm thấy trang" />
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-12">
      <aside className="md:col-span-4 lg:col-span-3">
        <nav className="notch gradient-card p-4" aria-label="Chính sách và hỗ trợ">
          <p className="mb-3 font-display text-sm font-semibold uppercase tracking-widest text-heading">Hỗ trợ khách hàng</p>
          <ul className="space-y-1">
            {POLICIES.map((item) => {
              let itemClass = 'block border-l-2 border-transparent px-3 py-2 text-sm text-ink hover:bg-soft hover:text-accent'
              if (item.slug === policy.slug) {
                itemClass = 'block border-l-2 border-accent bg-soft px-3 py-2 text-sm font-semibold text-accent'
              }
              return (
                <li key={item.slug}>
                  <Link to={'/chinh-sach/' + item.slug} className={itemClass} aria-current={item.slug === policy.slug ? 'page' : undefined}>
                    {item.title}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </aside>

      <article className="md:col-span-8 lg:col-span-9">
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-heading">{policy.title}</h1>
        <div className="mt-2 h-1 w-24 bg-brand-gradient" aria-hidden="true" />
        <div className="mt-8 space-y-6">
          {policy.sections.map((section) => (
            <section key={section.heading} className="notch gradient-card p-6">
              <h2 className="font-display text-lg font-semibold uppercase tracking-wide text-heading">{section.heading}</h2>
              <ul className="mt-3 space-y-2 text-ink">
                {section.paragraphs.map((paragraph) => (
                  <li key={paragraph} className="flex gap-3 leading-relaxed">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden="true" />
                    <span>{fillSettings(paragraph, shippingFee, freeShipThreshold)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </article>
    </div>
  )
}
