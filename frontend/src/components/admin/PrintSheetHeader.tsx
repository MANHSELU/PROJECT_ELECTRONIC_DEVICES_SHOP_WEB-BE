import { SHOP_ADDRESS, SHOP_EMAIL, SHOP_HOTLINE, SHOP_NAME_FIRST, SHOP_NAME_SECOND } from '../../config/shopInfo'

interface PrintSheetHeaderProps {
  title: string
  code: string
  dateText: string
}

export default function PrintSheetHeader({ title, code, dateText }: PrintSheetHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
      <div>
        <p className="font-display text-3xl font-bold uppercase tracking-widest">
          <span className="text-brand">{SHOP_NAME_FIRST}</span>
          <span className="text-heading">{SHOP_NAME_SECOND}</span>
        </p>
        <p className="mt-1 text-xs text-muted">{SHOP_ADDRESS}</p>
        <p className="text-xs text-muted">
          Hotline: {SHOP_HOTLINE} · Email: {SHOP_EMAIL}
        </p>
      </div>
      <div className="text-right">
        <p className="font-display text-2xl font-bold uppercase tracking-wide text-heading">{title}</p>
        <p className="font-mono text-sm text-brand">{code}</p>
        <p className="text-xs text-muted">{dateText}</p>
      </div>
    </div>
  )
}
