import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { ExcelImportError, downloadExcelTemplate, uploadExcelFile } from '../../api/excel'
import Button from '../Button'
import { useToast } from '../../context/ToastContext'
import type { ExcelImportResponse, ExcelRowError } from '../../types/excel'

interface ExcelImportButtonsProps {
  templateUrl: string
  importUrl: string
  fileName: string
  onImported: (result: ExcelImportResponse) => void
}

function buildSuccessText(result: ExcelImportResponse): string {
  if (Array.isArray(result)) {
    return 'Đã đọc ' + result.length + ' dòng từ file, hãy kiểm tra rồi lưu'
  }
  return 'Đã nhập xong: thêm mới ' + result.created + ', cập nhật ' + result.updated
}

export default function ExcelImportButtons({ templateUrl, importUrl, fileName, onImported }: ExcelImportButtonsProps) {
  const { showToast } = useToast()
  const fileInput = useRef<HTMLInputElement>(null)
  const [downloading, setDownloading] = useState<boolean>(false)
  const [uploading, setUploading] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [errorRows, setErrorRows] = useState<ExcelRowError[]>([])
  const [dialogOpen, setDialogOpen] = useState<boolean>(false)

  async function handleDownload() {
    setDownloading(true)
    try {
      await downloadExcelTemplate(templateUrl, fileName)
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Không tải được file mẫu')
    }
    setDownloading(false)
  }

  function openFilePicker() {
    if (fileInput.current !== null) {
      fileInput.current.click()
    }
  }

  function showImportError(err: unknown) {
    if (err instanceof ExcelImportError && err.status === 400) {
      setErrorMessage(err.message)
      setErrorRows(err.rows)
      setDialogOpen(true)
      return
    }
    showToast('error', err instanceof Error ? err.message : 'Nhập file thất bại')
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files
    if (files === null || files.length === 0) {
      return
    }
    const file = files[0]
    event.target.value = ''
    setUploading(true)
    try {
      const result = await uploadExcelFile(importUrl, file)
      showToast('success', buildSuccessText(result))
      onImported(result)
    } catch (err) {
      showImportError(err)
    }
    setUploading(false)
  }

  return (
    <>
      <Button type="button" onClick={handleDownload} disabled={downloading}>
        {downloading ? 'Đang tải...' : 'Tải file mẫu'}
      </Button>
      <Button type="button" onClick={openFilePicker} disabled={uploading}>
        {uploading ? 'Đang nhập...' : 'Nhập từ Excel'}
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        aria-label="Chọn file Excel"
        onChange={handleFileChange}
      />

      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setDialogOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="excel-error-title"
            className="notch w-full max-w-2xl border border-line bg-card p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="excel-error-title" className="mb-1 font-display text-lg font-bold uppercase tracking-wide text-heading">
              Không nhập được file
            </h2>
            <p className="mb-4 text-sm text-danger">{errorMessage}</p>
            {errorRows.length > 0 && (
              <div className="notch-sm mb-4 max-h-[50vh] overflow-auto border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-soft">
                    <tr className="font-display text-xs uppercase tracking-wide text-muted">
                      <th className="p-2">Dòng</th>
                      <th className="p-2">Lỗi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {errorRows.map((item) => (
                      <tr key={item.row} className="border-t border-line align-top">
                        <td className="p-2 font-mono">{item.row}</td>
                        <td className="p-2">{item.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mb-4 text-xs text-muted">Chưa có dòng nào được lưu. Hãy sửa file rồi nhập lại.</p>
            <div className="flex justify-end">
              <Button type="button" variant="primary" onClick={() => setDialogOpen(false)}>
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
