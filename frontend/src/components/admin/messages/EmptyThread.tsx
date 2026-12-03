export default function EmptyThread() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-soft text-accent">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.4A8 8 0 1 1 21 12z" />
          <path d="M8.5 12h.01M12.5 12h.01M16.5 12h.01" strokeLinecap="round" strokeWidth="2.5" />
        </svg>
      </span>
      <p className="font-display text-lg font-bold uppercase tracking-wide text-heading">Chưa chọn cuộc trò chuyện</p>
      <p className="max-w-xs text-sm text-muted">Chọn một khách hàng ở danh sách bên trái để xem và trả lời tin nhắn.</p>
    </div>
  )
}
