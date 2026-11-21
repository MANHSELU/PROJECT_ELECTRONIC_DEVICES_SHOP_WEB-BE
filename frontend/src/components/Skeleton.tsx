// Khung xám nhấp nháy khi đang tải dữ liệu
export default function Skeleton({ className = '' }: { className?: string }) {
  return <div className={'skeleton ' + className} aria-hidden="true" />
}
