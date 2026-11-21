import { useScramble } from '../hooks/useScramble'
import { useTilt } from '../hooks/useTilt'
import ButtonLink from './ButtonLink'

const HEADLINE = 'NÂNG CẤP SỨC MẠNH CHO BỘ MÁY CỦA BẠN'
const FRONT_FANS = [0, 1, 2]
const GPU_FANS = [0, 1, 2]
const RAM_STICKS = [1, 2, 3, 4]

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
          <div className="pc-scene">
            <div ref={tilt.ref} className="pc-tilt">
              <div className="pc">
                <div className="pc-shadow" />
                <div className="pc-face pc-front">
                  <div className="pc-mesh" />
                  <div className="pc-strip" />
                  <div className="pc-power" />
                </div>
                <div className="pc-face pc-back" />
                <div className="pc-face pc-steel" />
                <div className="pc-face pc-top">
                  <div className="pc-slots" />
                </div>
                <div className="pc-face pc-bottom" />
                <div className="pc-face pc-glass">
                  <div className="pc-fanstack">
                    {FRONT_FANS.map((index) => (
                      <div key={index} className="pc-fan" />
                    ))}
                  </div>
                  <div className="pc-board" />
                  <div className="pc-vrm" />
                  <div className="pc-cpu">
                    <div className="pc-fan pc-fan-cpu" />
                  </div>
                  {RAM_STICKS.map((index) => (
                    <div key={index} className={'pc-ram pc-ram-' + index} />
                  ))}
                  <div className="pc-gpu">
                    {GPU_FANS.map((index) => (
                      <div key={index} className="pc-fan pc-fan-gpu" />
                    ))}
                  </div>
                  <div className="pc-psu">
                    <div className="pc-logo" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
