import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="relative mt-16 border-t border-line bg-card text-muted">
      <div className="h-px bg-brand-gradient" aria-hidden="true" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm md:grid-cols-3">
        <div>
          <p className="font-display text-xl font-bold uppercase tracking-wider">
            <span className="text-gradient">Sale</span>
            <span className="text-heading">Project</span>
          </p>
          <p className="mt-2">Linh kiện PC chính hãng: CPU, VGA, RAM, mainboard, SSD, nguồn, case, tản nhiệt.</p>
        </div>
        <nav className="flex flex-col gap-2" aria-label="Liên kết cuối trang">
          <p className="font-display font-semibold uppercase tracking-wide text-heading">Mua sắm</p>
          <Link to="/products" className="hover:text-accent">
            Sản phẩm
          </Link>
          <Link to="/orders" className="hover:text-accent">
            Đơn hàng
          </Link>
          <Link to="/profile" className="hover:text-accent">
            Tài khoản
          </Link>
        </nav>
        <div>
          <p className="font-display font-semibold uppercase tracking-wide text-heading">Cam kết</p>
          <p className="mt-2">Hàng chính hãng, bảo hành đầy đủ, giao nhanh, hỗ trợ kỹ thuật tận tình.</p>
        </div>
      </div>
      <p className="border-t border-line py-4 text-center text-xs">SaleProject (đồ án môn học)</p>
    </footer>
  )
}
