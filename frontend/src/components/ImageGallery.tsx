import { useState } from 'react'
import type { ProductImage } from '../types/product'

// Thư viện ảnh: bấm ảnh nhỏ để đổi ảnh lớn, rê chuột để phóng to
export default function ImageGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const [selected, setSelected] = useState<number>(0)
  const [zoom, setZoom] = useState<boolean>(false)

  if (images.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-lg bg-slate-100 text-sm text-muted">
        Chưa có ảnh
      </div>
    )
  }

  const current = images[selected] ?? images[0]
  let imageClass = 'h-full w-full object-contain transition-transform duration-200'
  if (zoom) {
    imageClass = imageClass + ' scale-150'
  }

  return (
    <div>
      <div
        className="aspect-square cursor-zoom-in overflow-hidden rounded-lg border border-slate-200 bg-white"
        onMouseEnter={() => setZoom(true)}
        onMouseLeave={() => setZoom(false)}
      >
        <img src={current.url} alt={name} className={imageClass} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setSelected(index)}
            aria-label={'Xem ảnh ' + (index + 1)}
            className={
              'h-16 w-16 overflow-hidden rounded border bg-white ' +
              (index === selected ? 'border-navy border-2' : 'border-slate-300')
            }
          >
            <img src={image.url} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}
