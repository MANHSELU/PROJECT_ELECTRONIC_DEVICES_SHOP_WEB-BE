import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { banUser, getAdminUsers, unbanUser } from '../../api/admin'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Pagination from '../../components/admin/Pagination'
import CreateStaffForm from '../../components/admin/CreateStaffForm'
import StatusBadge from '../../components/admin/StatusBadge'
import UserRoleSelect from '../../components/admin/UserRoleSelect'
import { useToast } from '../../context/ToastContext'
import type { AdminUser, AdminUserPage } from '../../types/admin'
import { getRoleLabel } from '../../utils/roles'

const PAGE_SIZE = 10

function isChangeableRole(role: string): boolean {
  return role === 'MEMBER' || role === 'SALE' || role === 'TECHNICIAN'
}

export default function AdminUsersPage() {
  const { showToast } = useToast()
  const [keyword, setKeyword] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [page, setPage] = useState<number>(0)
  const [appliedKeyword, setAppliedKeyword] = useState<string>('')
  const [appliedStatus, setAppliedStatus] = useState<string>('')
  const [data, setData] = useState<AdminUserPage | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [reload, setReload] = useState<number>(0)
  const [formOpen, setFormOpen] = useState<boolean>(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const result = await getAdminUsers(appliedKeyword, appliedStatus, page, PAGE_SIZE)
        setData(result)
        setError('')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không tải được người dùng')
      }
      setLoading(false)
    }
    load()
  }, [appliedKeyword, appliedStatus, page, reload])

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    setPage(0)
    setAppliedKeyword(keyword.trim())
    setAppliedStatus(status)
  }

  async function handleToggleBan(user: AdminUser) {
    const isBanned = user.status === 'BANNED'
    const question = isBanned ? 'Mở khóa tài khoản ' : 'Khóa tài khoản '
    if (!window.confirm(question + user.email + '?')) {
      return
    }
    try {
      if (isBanned) {
        await unbanUser(user.user_id)
        showToast('success', 'Đã mở khóa tài khoản')
      } else {
        await banUser(user.user_id)
        showToast('success', 'Đã khóa tài khoản')
      }
      setReload(reload + 1)
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Thao tác thất bại')
    }
  }

  function handleStaffCreated() {
    setFormOpen(false)
    showToast('success', 'Đã tạo tài khoản nhân viên')
    setReload(reload + 1)
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Tài khoản &amp; phân quyền</h1>
        {!formOpen && (
          <Button type="button" variant="primary" onClick={() => setFormOpen(true)}>
            Tạo nhân viên
          </Button>
        )}
      </div>

      {formOpen && <CreateStaffForm onCreated={handleStaffCreated} onCancel={() => setFormOpen(false)} />}

      <form onSubmit={handleSearch} className="mb-4 flex flex-wrap gap-2">
        <label htmlFor="user-keyword" className="sr-only">
          Tìm theo tên hoặc email
        </label>
        <input
          id="user-keyword"
          className="input-field max-w-xs"
          placeholder="Tìm theo tên hoặc email"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <label htmlFor="user-status" className="sr-only">
          Trạng thái
        </label>
        <select id="user-status" className="input-field max-w-[10rem]" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Mọi trạng thái</option>
          <option value="ACTIVE">Hoạt động</option>
          <option value="BANNED">Bị khóa</option>
        </select>
        <Button type="submit">Tìm</Button>
      </form>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}

      {!loading && data !== null && data.items.length === 0 && <p className="text-muted">Không có người dùng nào.</p>}

      {data !== null && data.items.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Tên</th>
                <th className="p-3">Email</th>
                <th className="p-3">Vai trò</th>
                <th className="p-3">Số đơn</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((user) => (
                <tr key={user.user_id} className="row-glow border-b border-line even:bg-soft/40">
                  <td className="p-3">{user.user_name}</td>
                  <td className="p-3 font-mono">{user.email}</td>
                  <td className="p-3">
                    {isChangeableRole(user.role) ? (
                      <UserRoleSelect user={user} onChanged={() => setReload(reload + 1)} />
                    ) : (
                      <span className="font-display text-xs font-semibold uppercase tracking-wide text-brand">{getRoleLabel(user.role)}</span>
                    )}
                  </td>
                  <td className="p-3 font-mono">{user.orderCount}</td>
                  <td className="p-3">
                    <StatusBadge value={user.status} />
                  </td>
                  <td className="p-3">
                    {user.role !== 'ADMIN' && (
                      <button type="button" className="notch-sm px-2 py-1 font-semibold text-brand hover:bg-glow/10" onClick={() => handleToggleBan(user)}>
                        {user.status === 'BANNED' ? 'Mở khóa' : 'Khóa'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data !== null && <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  )
}
