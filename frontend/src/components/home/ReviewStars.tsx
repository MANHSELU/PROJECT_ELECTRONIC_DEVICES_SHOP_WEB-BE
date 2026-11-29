const MAX_STARS = 5

function buildStarText(rating: number): string {
  let text = ''
  for (let i = 1; i <= MAX_STARS; i++) {
    if (i <= rating) {
      text = text + '★'
    } else {
      text = text + '☆'
    }
  }
  return text
}

export default function ReviewStars({ rating }: { rating: number }) {
  let safeRating = Math.round(rating)
  if (safeRating < 0) {
    safeRating = 0
  }
  if (safeRating > MAX_STARS) {
    safeRating = MAX_STARS
  }
  const label = safeRating + ' trên ' + MAX_STARS + ' sao'

  return (
    <span className="flex items-center gap-2">
      <span role="img" aria-label={label} className="text-lg leading-none tracking-wider text-warning">
        {buildStarText(safeRating)}
      </span>
      <span className="font-mono text-xs text-muted" aria-hidden="true">
        {safeRating}/{MAX_STARS}
      </span>
    </span>
  )
}
