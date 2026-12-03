export default function Avatar({ name }: { name: string }) {
  let initial = '?'
  if (name.trim() !== '') {
    initial = name.trim().charAt(0).toUpperCase()
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-gradient font-display text-base font-bold text-navy"
    >
      {initial}
    </span>
  )
}
