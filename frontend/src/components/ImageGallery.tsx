import { useState } from 'react'
import { useTilt } from '../hooks/useTilt'
import type { ProductImage } from '../types/product'

export default function ImageGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const [selected, setSelected] = useState<number>(0)
  const [zoom, setZoom] = useState<boolean>(false)
  const tilt = useTilt(8)

  if (images.length === 0) {
    return (
      <div className="notch flex aspect-square items-center justify-center border border-line bg-soft text-sm text-muted">
        Chưa có ảnh
      </div>
    )
  }

  const current = images[selected] ?? images[0]
  let imageClass = 'h-full w-full object-contain transition-transform duration-200'
  if (zoom) {
    imageClass = imageClass + ' scale-125'
  }

  function handleEnter() {
    setZoom(true)
  }

  function handleLeave() {
    setZoom(false)
    tilt.onMouseLeave()
  }

  return (
    <div>
      <div style={{ perspective: '900px' }}>
        <div
          ref={tilt.ref}
          className="gradient-card aspect-square cursor-zoom-in transition-transform duration-150 ease-out"
          onMouseEnter={handleEnter}
          onMouseMove={tilt.onMouseMove}
          onMouseLeave={handleLeave}
        >
          <div className="m-px h-[calc(100%-2px)] overflow-hidden bg-card">
            <img src={current.url} alt={name} className={imageClass} />
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setSelected(index)}
            aria-label={'Xem ảnh ' + (index + 1)}
            aria-current={index === selected ? 'true' : undefined}
            className={
              'notch-sm h-16 w-16 overflow-hidden border-2 bg-card transition-shadow ' +
              (index === selected
                ? 'border-accent shadow-[0_0_12px_rgb(var(--color-glow)/0.5)]'
                : 'border-line hover:border-accent')
            }
          >
            <img src={image.url} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}
