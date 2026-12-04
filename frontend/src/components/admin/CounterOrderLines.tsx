import type { CounterFormLine } from '../../types/counterOrder'
import { getCounterLineTotal, getShortage, toNumber } from '../../utils/counterLines'
import { formatPrice } from '../../utils/formatPrice'
import ProductThumb from '../ProductThumb'

interface CounterOrderLinesProps {
  lines: CounterFormLine[]
}

export default function CounterOrderLines({ lines }: CounterOrderLinesProps) {
  if (lines.length === 0) {
    return <p className="p-4 text-center text-muted">Báo giá chưa có dòng nào.</p>
  }

  return (
    <table className="w-full text-left text-sm">
      <thead className="bg-soft">
        <tr className="font-display text-xs uppercase tracking-wide text-muted">
          <th className="p-3">#</th>
          <th className="p-3">Sản phẩm / thông số</th>
          <th className="p-3">SL</th>
          <th className="p-3">Đơn giá</th>
          <th className="p-3">Tình trạng</th>
          <th className="p-3 text-right">Thành tiền</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line, index) => {
          const shortage = getShortage(line)
          return (
            <tr key={line.key} className="border-t border-line">
              <td className="p-3 font-mono">{index + 1}</td>
              <td className="min-w-[20rem] p-3">
                <div className="flex items-center gap-3">
                  <ProductThumb url={line.imageUrl} alt={line.name} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-heading">{line.name}</p>
                    {line.lineType === 'STOCK' && <p className="font-mono text-xs text-muted">{line.sku}</p>}
                    {line.lineType === 'CUSTOM' && <p className="text-xs font-semibold text-accent">Hàng ngoài danh mục</p>}
                    {line.spec !== '' && <p className="whitespace-pre-line text-xs text-muted">{line.spec}</p>}
                  </div>
                </div>
              </td>
              <td className="p-3 font-mono">{line.quantity}</td>
              <td className="whitespace-nowrap p-3 font-mono">{formatPrice(toNumber(line.unitPrice))}</td>
              <td className="p-3 text-xs">
                {line.lineType === 'STOCK' && shortage === 0 && <p className="text-success">Đủ hàng</p>}
                {shortage > 0 && <p className="text-warning">Thiếu {shortage}, sẽ đặt NCC</p>}
                {line.lineType === 'CUSTOM' && <p className="text-warning">Sẽ đặt NCC</p>}
              </td>
              <td className="whitespace-nowrap p-3 text-right font-mono">{formatPrice(getCounterLineTotal(line))}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
