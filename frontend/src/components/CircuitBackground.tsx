// Họa tiết đường mạch điện mờ, chỉ để trang trí (tương phản thấp)
export default function CircuitBackground() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="circuit" width="160" height="160" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#94A3B8" strokeWidth="1.5">
            <path d="M0 40 H50 L70 60 H120 L140 40 H160" />
            <path d="M40 160 V110 L60 90 V50" />
            <path d="M100 0 V30 L120 50 V100 L100 120 V160" />
            <path d="M0 130 H30 L50 150 H80" />
          </g>
          <g fill="#0F2A43" stroke="#94A3B8" strokeWidth="1.5">
            <circle cx="50" cy="40" r="4" />
            <circle cx="120" cy="60" r="4" />
            <circle cx="60" cy="50" r="4" />
            <circle cx="100" cy="30" r="4" />
            <circle cx="30" cy="130" r="4" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#circuit)" />
    </svg>
  )
}
