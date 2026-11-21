import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="mt-12 bg-navy text-slate-200">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4 py-8 text-sm">
        <div>
          <p className="font-mono text-lg font-bold text-white">SaleProject</p>
          <p>Shop linh kiện điện tử (đồ án môn học)</p>
        </div>
        <nav className="flex gap-4" aria-label="Liên kết cuối trang">
          <Link to="/products" className="hover:underline">
            Sản phẩm
          </Link>
          <Link to="/orders" className="hover:underline">
            Đơn hàng
          </Link>
          <Link to="/profile" className="hover:underline">
            Tài khoản
          </Link>
        </nav>
      </div>
    </footer>
  )
}
