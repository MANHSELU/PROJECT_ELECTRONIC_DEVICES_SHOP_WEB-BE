# Backend NeonRig (Node.js + Express + TypeScript)

Cần Node.js từ 22.18 và MySQL 8. Node chạy thẳng file `.ts`, không cần bước build.

## Chạy lần đầu

1. `npm install`
2. Chép `.env.example` thành `.env` rồi điền mật khẩu MySQL, `JWT_SECRET` (từ 32 ký tự), Gmail và Cloudinary.
3. `npm run db:create` để tạo database và bảng.
4. `npm run db:seed` nếu muốn có tài khoản và sản phẩm mẫu.
5. `npm run dev`, backend chạy ở http://localhost:8080.

Frontend không phải đổi gì, vẫn `npm run dev` trong thư mục `frontend`.

## Lệnh khác

| Lệnh | Việc |
|---|---|
| `npm start` | Chạy không tự khởi động lại khi sửa code |
| `npm test` | Chạy test, dùng database riêng `sales_shop_node_test` |
| `npm run typecheck` | Kiểm tra kiểu |

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `src/routes` | Khai báo đường dẫn API và quyền |
| `src/services` | Nghiệp vụ và câu lệnh SQL |
| `src/middleware` | Đăng nhập, phân quyền, tải file, xử lý lỗi |
| `src/utils` | Hàm dùng chung: kiểm tra dữ liệu, ngày giờ, giá |
| `src/errors` | Danh sách mã lỗi |
| `src/jobs.ts` | Việc tự chạy: hủy đơn quá hạn, hết hạn báo giá |
| `database` | Cấu trúc bảng và dữ liệu mẫu |

Một yêu cầu đi theo thứ tự: route kiểm tra quyền, gọi service, service đọc hoặc ghi MySQL rồi trả JSON. Thao tác ghi nhiều bảng nằm trong `transaction(...)`, có lỗi thì hoàn tác hết.
