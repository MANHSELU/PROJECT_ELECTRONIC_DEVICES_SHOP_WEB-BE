import { Link } from 'react-router-dom'
import CircuitBackground from './CircuitBackground'

// Khối giới thiệu đầu trang chủ
export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      <CircuitBackground />
      <div className="relative mx-auto max-w-6xl px-4 py-16 md:py-24">
        <h1 className="max-w-2xl text-3xl font-bold md:text-5xl">Linh kiện điện tử chính hãng, đủ thông số</h1>
        <p className="mt-4 max-w-xl text-slate-200">
          Vi điều khiển, cảm biến, điện trở, tụ điện, module và dụng cụ. Tìm nhanh theo mã linh kiện và thông số kỹ thuật.
        </p>
        <Link
          to="/products"
          className="mt-8 inline-block rounded bg-accent px-6 py-3 font-semibold text-on-fill transition-colors duration-150 hover:bg-accent-hover"
        >
          Xem sản phẩm
        </Link>
      </div>
    </section>
  )
}
