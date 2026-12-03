interface ProductThumbProps {
  url: string | null | undefined
  alt: string
  size: number
}

export default function ProductThumb({ url, alt, size }: ProductThumbProps) {
  const boxStyle = { width: size, height: size }

  if (url) {
    return <img src={url} alt={alt} style={boxStyle} className="notch-sm shrink-0 border border-line bg-soft object-cover" />
  }

  return (
    <span style={boxStyle} className="notch-sm inline-flex shrink-0 items-center justify-center border border-line bg-soft text-muted" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-1/2 w-1/2">
        <rect x="3" y="4" width="18" height="16" rx="1" />
        <circle cx="9" cy="10" r="1.5" />
        <path d="M21 16l-5-5-9 9" />
      </svg>
    </span>
  )
}
