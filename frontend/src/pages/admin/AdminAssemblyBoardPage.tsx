import { useEffect, useState } from 'react'
import { claimJob, finishJob, getAssemblyJobs, reportJobIssue, startJob } from '../../api/assembly'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import AssemblyJobCard from '../../components/admin/AssemblyJobCard'
import FinishJobDialog from '../../components/admin/FinishJobDialog'
import ReportIssueDialog from '../../components/admin/ReportIssueDialog'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { AssemblyJob, ReportIssueRequest } from '../../types/assembly'
import { getAssemblyErrorText } from '../../utils/assemblyErrors'
import { getErrorText } from '../../utils/errors'

const REFRESH_MS = 30000

interface BoardColumn {
  status: string
  title: string
  jobs: AssemblyJob[]
}

export default function AdminAssemblyBoardPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [jobs, setJobs] = useState<AssemblyJob[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)
  const [onlyMine, setOnlyMine] = useState<boolean>(false)
  const [finishTarget, setFinishTarget] = useState<AssemblyJob | null>(null)
  const [reportTarget, setReportTarget] = useState<AssemblyJob | null>(null)
  const [lastLoaded, setLastLoaded] = useState<string>('')

  let role = ''
  let userName = ''
  if (user !== null) {
    role = user.role
    userName = user.userName
  }
  const canWork = role === 'TECHNICIAN'
  const showOrderLink = role === 'ADMIN' || role === 'SALE'

  async function loadJobs() {
    try {
      const data = await getAssemblyJobs()
      setJobs(data)
      setError('')
      setLastLoaded(new Date().toLocaleTimeString('vi-VN'))
    } catch (err) {
      setError(getErrorText(err))
    }
    setLoading(false)
  }

  useEffect(() => {
    loadJobs()
    const timer = window.setInterval(() => {
      loadJobs()
    }, REFRESH_MS)
    return () => {
      window.clearInterval(timer)
    }
  }, [])

  function isMine(job: AssemblyJob): boolean {
    if (userName === '' || job.assignedTechnicianName === null) {
      return false
    }
    return job.assignedTechnicianName === userName
  }

  function replaceJob(updated: AssemblyJob) {
    const result: AssemblyJob[] = []
    for (let i = 0; i < jobs.length; i++) {
      if (jobs[i].orderId === updated.orderId) {
        result.push(updated)
      } else {
        result.push(jobs[i])
      }
    }
    setJobs(result)
  }

  async function runAction(action: () => Promise<AssemblyJob>, successText: string) {
    setBusy(true)
    try {
      const updated = await action()
      replaceJob(updated)
      showToast('success', successText)
      setBusy(false)
      return true
    } catch (err) {
      showToast('error', getAssemblyErrorText(err))
      setBusy(false)
      loadJobs()
      return false
    }
  }

  function handleClaim(job: AssemblyJob) {
    runAction(() => claimJob(job.orderId), 'Đã nhận việc ' + job.orderCode)
  }

  function handleStart(job: AssemblyJob) {
    runAction(() => startJob(job.orderId), 'Bắt đầu lắp ' + job.orderCode)
  }

  async function handleFinish(note: string) {
    if (finishTarget === null) {
      return
    }
    const target = finishTarget
    const ok = await runAction(() => finishJob(target.orderId, note), 'Đã hoàn tất ' + target.orderCode)
    if (ok) {
      setFinishTarget(null)
      loadJobs()
    }
  }

  async function handleReport(data: ReportIssueRequest) {
    if (reportTarget === null) {
      return
    }
    const target = reportTarget
    const ok = await runAction(() => reportJobIssue(target.orderId, data), 'Đã báo lỗi linh kiện cho ' + target.orderCode)
    if (ok) {
      setReportTarget(null)
    }
  }

  const columns: BoardColumn[] = [
    { status: 'WAITING_ASSEMBLY', title: 'Chờ lắp', jobs: [] },
    { status: 'ASSEMBLING', title: 'Đang lắp', jobs: [] },
    { status: 'WAITING_STOCK', title: 'Chờ linh kiện thay thế', jobs: [] },
  ]
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i]
    if (onlyMine && !isMine(job)) {
      continue
    }
    for (let j = 0; j < columns.length; j++) {
      if (columns[j].status === job.status) {
        columns[j].jobs.push(job)
      }
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Lắp ráp máy</h1>
          <p className="text-xs text-muted">
            Tự làm mới mỗi 30 giây{lastLoaded !== '' ? ', lần cuối lúc ' + lastLoaded : ''}
            {!canWork && ' · Bạn chỉ xem, không thao tác được'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {canWork && (
            <label className="flex items-center gap-2 text-sm text-heading">
              <input type="checkbox" checked={onlyMine} onChange={(event) => setOnlyMine(event.target.checked)} />
              Của tôi
            </label>
          )}
          <Button type="button" onClick={() => loadJobs()}>
            Tải lại
          </Button>
        </div>
      </div>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}

      {!loading && (
        <div className="grid gap-4 lg:grid-cols-3">
          {columns.map((column) => (
            <section key={column.status} className="notch flex min-h-[70vh] flex-col border border-line bg-soft/40 p-3">
              <h2 className="mb-3 flex items-center justify-between font-display font-semibold uppercase tracking-wide text-heading">
                {column.title}
                <span className="notch-sm border border-line-strong px-2 font-mono text-xs text-muted">{column.jobs.length}</span>
              </h2>
              {column.jobs.length === 0 && (
                <p className="flex flex-1 items-center justify-center border border-dashed border-line text-sm text-muted">Không có việc.</p>
              )}
              <div className="space-y-3">
                {column.jobs.map((job) => (
                  <AssemblyJobCard
                    key={job.orderId}
                    job={job}
                    canWork={canWork}
                    isMine={isMine(job)}
                    showOrderLink={showOrderLink}
                    busy={busy}
                    onClaim={handleClaim}
                    onStart={handleStart}
                    onFinish={(item) => setFinishTarget(item)}
                    onReport={(item) => setReportTarget(item)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {finishTarget !== null && (
        <FinishJobDialog orderCode={finishTarget.orderCode} saving={busy} onClose={() => setFinishTarget(null)} onSubmit={handleFinish} />
      )}
      {reportTarget !== null && (
        <ReportIssueDialog
          orderCode={reportTarget.orderCode}
          lines={reportTarget.lines}
          saving={busy}
          onClose={() => setReportTarget(null)}
          onSubmit={handleReport}
        />
      )}
    </div>
  )
}
