import { Link } from 'react-router-dom'

interface ForbiddenCardProps {
  text: string
  homePath: string
  homeLabel: string
}

export default function ForbiddenCard({ text, homePath, homeLabel }: ForbiddenCardProps) {
  return (
    <div className="mx-auto mt-16 max-w-md p-4">
      <div className="gradient-card">
        <div className="p-8 text-center">
          <p className="mb-2 font-mono text-4xl font-bold text-gradient">403</p>
          <h1 className="mb-2 font-display text-2xl font-bold uppercase tracking-wide text-heading">Không có quyền truy cập</h1>
          <p className="mb-4 text-muted">{text}</p>
          <Link to={homePath} className="btn btn-primary">
            {homeLabel}
          </Link>
        </div>
      </div>
    </div>
  )
}
