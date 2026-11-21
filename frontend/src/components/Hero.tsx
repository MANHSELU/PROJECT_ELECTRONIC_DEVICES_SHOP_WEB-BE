import { useScramble } from '../hooks/useScramble'
import { useTilt } from '../hooks/useTilt'
import ButtonLink from './ButtonLink'

const HEADLINE = 'NÂNG CẤP SỨC MẠNH CHO BỘ MÁY CỦA BẠN'

export default function Hero() {
  const scrambled = useScramble(HEADLINE)
  const tilt = useTilt(14)

  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="hero-grid-wrap" aria-hidden="true">
        <div className="hero-grid" />
      </div>
      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-16 md:grid-cols-2 md:py-24">
        <div>
          <p className="inline-block border border-accent px-3 py-1 font-display text-xs font-semibold uppercase tracking-widest text-accent">
            Linh kiện PC chính hãng
          </p>
          <h1 className="mt-5 font-display text-3xl font-bold uppercase leading-tight tracking-wide text-heading md:text-5xl">
            <span className="sr-only">{HEADLINE}</span>
            <span aria-hidden="true">{scrambled}</span>
          </h1>
          <p className="mt-4 max-w-xl text-muted">
            CPU, VGA, RAM, mainboard, SSD, nguồn, case và tản nhiệt. Tìm nhanh theo mã sản phẩm và thông số kỹ thuật.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/products" variant="primary" className="px-6 py-3">
              Mua sắm ngay
            </ButtonLink>
            <ButtonLink to="/products" variant="secondary" className="px-6 py-3">
              Xây dựng cấu hình
            </ButtonLink>
          </div>
        </div>

        <div
          className="flex h-72 items-center justify-center"
          onMouseMove={tilt.onMouseMove}
          onMouseLeave={tilt.onMouseLeave}
          aria-hidden="true"
        >
          <div className="chip-scene">
            <div ref={tilt.ref} className="chip-tilt">
              <div className="chip">
                <div className="chip-glow" />
                <div className="chip-face chip-back" />
                <div className="chip-face chip-left" />
                <div className="chip-face chip-right" />
                <div className="chip-face chip-top" />
                <div className="chip-face chip-bottom" />
                <div className="chip-face chip-front">
                  <div className="chip-die" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
