// Hàm gọi API dùng chung: luôn gửi cookie (credentials: 'include')

// Lỗi có kèm mã HTTP để trang hiển thị thông báo
export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

// Lấy câu thông báo lỗi từ phản hồi của backend
async function readErrorMessage(response: Response): Promise<string> {
  const text = await response.text()
  if (text === '') {
    return 'Có lỗi xảy ra (mã ' + response.status + ')'
  }
  // Backend thường trả JSON { message }, nhưng vài API trả chuỗi thường
  try {
    const data = JSON.parse(text)
    if (data.message) {
      return data.message
    }
    if (data.messages) {
      return data.messages
    }
  } catch (error) {
    return text
  }
  return text
}

// Gửi request và trả về dữ liệu JSON (hoặc null nếu phản hồi rỗng)
export async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const options: RequestInit = {
    method: method,
    credentials: 'include',
    headers: {},
  }
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }

  const response = await fetch(url, options)

  // Kiểm tra lỗi trước, rồi mới đọc dữ liệu
  if (!response.ok) {
    const message = await readErrorMessage(response)
    throw new ApiError(message, response.status)
  }

  const text = await response.text()
  if (text === '') {
    return null as T
  }
  try {
    return JSON.parse(text) as T
  } catch (error) {
    return null as T
  }
}
