import { useEffect, useState } from 'react'
import { deletePcBuild, getPcBuilds } from '../../api/pcBuilder'
import type { PcBuild } from '../../types/pcBuilder'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import ProductThumb from '../ProductThumb'

interface SavedPcBuildsDialogProps {
  onOpen: (build: PcBuild) => void
  onClose: () => void
}

export default function SavedPcBuildsDialog({ onOpen, onClose }: SavedPcBuildsDialogProps) {
  const [builds, setBuilds] = useState<PcBuild[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  async function loadBuilds() {
    setLoading(true)
    try {
      const data = await getPcBuilds()
      setBuilds(data)
      setError('')
    } catch (err) {
      setError(getErrorText(err))
    }
    setLoading(false)
  }

  useEffect(() => {
    loadBuilds()
  }, [])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  async function handleDelete(build: PcBuild) {
    if (!window.confirm('Xóa cấu hình "' + build.name + '"?')) {
      return
    }
    try {
      await deletePcBuild(build.id)
      await loadBuilds()
    } catch (err) {
      setError(getErrorText(err))
    }
  }

  const templates: PcBuild[] = []
  const others: PcBuild[] = []
  for (let i = 0; i < builds.length; i++) {
    if (builds[i].template) {
      templates.push(builds[i])
    } else {
      others.push(builds[i])
    }
  }

  function renderBuild(build: PcBuild) {
    return (
      <li key={build.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 text-sm last:border-b-0">
        <span className="min-w-0">
          <span className="block font-semibold text-heading">
            {build.name}
            {build.template && <span className="ml-2 text-xs text-info">Mẫu</span>}
          </span>
          <span className="block text-xs text-muted">
            {build.lines.length} linh kiện · {build.createdByName === null ? '' : build.createdByName + ' · '}
            {formatDateTime(build.createdAt)}
          </span>
          <span className="mt-1 flex flex-wrap gap-1">
            {build.lines.map((line, index) => (
              <ProductThumb key={index} url={line.imageUrl} alt={line.name} size={32} />
            ))}
          </span>
        </span>
        <span className="flex items-center gap-2">
          <span className="font-mono text-brand">{formatPrice(build.total)}</span>
          <button type="button" className="notch-sm px-2 py-1 font-semibold text-brand hover:bg-glow/10" onClick={() => onOpen(build)}>
            Mở
          </button>
          {build.canEdit && (
            <button type="button" className="notch-sm px-2 py-1 font-semibold text-danger hover:bg-danger/10" onClick={() => handleDelete(build)}>
              Xóa
            </button>
          )}
        </span>
      </li>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-builds-title"
        className="notch flex max-h-[90vh] w-full max-w-2xl flex-col border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="saved-builds-title" className="font-display text-lg font-bold uppercase tracking-wide text-heading">
            Cấu hình đã lưu
          </h2>
          <button type="button" className="px-2 text-xl text-muted hover:text-heading" onClick={onClose} aria-label="Đóng">
            ×
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          {loading && <p className="text-sm text-muted">Đang tải...</p>}
          {error !== '' && <p className="mb-2 text-sm text-danger">{error}</p>}
          {!loading && builds.length === 0 && <p className="text-sm text-muted">Chưa có cấu hình nào.</p>}
          {templates.length > 0 && (
            <div className="mb-4">
              <h3 className="mb-1 font-display text-sm font-semibold uppercase tracking-wide text-heading">Cấu hình mẫu</h3>
              <ul className="border border-line">{templates.map((build) => renderBuild(build))}</ul>
            </div>
          )}
          {others.length > 0 && (
            <div>
              <h3 className="mb-1 font-display text-sm font-semibold uppercase tracking-wide text-heading">Cấu hình đã lưu</h3>
              <ul className="border border-line">{others.map((build) => renderBuild(build))}</ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
