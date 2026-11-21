# Giai đoạn 2 – Hợp đồng API cho các chức năng còn lại

> Mục đích: backend và frontend làm **song song**, cả hai bám theo tài liệu này để không lệch dữ liệu.
> Quy ước chung: lỗi trả `{ "message": "...", "code": N }`; phân trang trả `{ "items" hoặc "content": [...], "page", "size", "totalElements", "totalPages" }` (mỗi API ghi rõ tên khóa); thời gian dạng ISO `2026-11-21T17:23:44`; tiền dạng số (VND, backend dùng BigDecimal).
> Quy ước mã lỗi: mỗi chức năng một dải mã, thêm vào **cuối** `ErrorCode`.

| Chức năng | Dải mã lỗi |
|---|---|
| messages | 12000+ |
| notifications | 13000+ |
| addresses | 14000+ |
| google-login | 15000+ |
| admin-extras | 16000+ |
| price-tiers | 17000+ |
| voucher-settings | 18000+ |

---

## 1. Nhắn tin hỗ trợ (feature/messages)

Một cuộc trò chuyện duy nhất giữa mỗi khách (MEMBER) và shop (ADMIN). Không dùng WebSocket: FE **hỏi lại mỗi 10 giây** (polling).

Entity `Messages` giữ nguyên các trường cũ, **thêm** `is_read` (boolean, mặc định false). Thời gian do **server** đặt. Người nhận của tin khách gửi là admin đầu tiên (admin có `user_id` nhỏ nhất); không có admin thì lỗi 400.

**Member** (`MEMBER`):
- `GET /api/messages` → `[ { "id", "content", "createdAt", "fromMe": true|false } ]` sắp xếp cũ → mới (gồm cả tin gửi và tin nhận). Khi gọi, các tin admin gửi cho khách được đánh dấu đã đọc.
- `POST /api/messages` body `{ "content" }` (1–1000 ký tự, không toàn khoảng trắng) → 201, trả tin vừa tạo.
- `GET /api/messages/unread-count` → `{ "count": n }`.

**Admin** (`ADMIN`):
- `GET /api/admin/conversations` → `[ { "userId", "userName", "email", "lastMessage", "lastAt", "unreadCount" } ]` mới nhất trước.
- `GET /api/admin/conversations/{userId}/messages` → như trên (`fromMe` = admin gửi); đánh dấu tin của khách là đã đọc.
- `POST /api/admin/conversations/{userId}/messages` body `{ "content" }` → 201.
- `GET /api/admin/messages/unread-count` → `{ "count": n }` (tổng tin khách chưa đọc).

Gỡ các API cũ `/api/sendMessages`, `/api/getMessage` và các class liên quan.

## 2. Thông báo trong web (feature/notifications)

Entity `Notifications` có sẵn: **mở rộng** thêm `title`, `link`, `is_read`, `created_at` (giữ cột cũ nếu không xung đột).

- `GET /api/notifications?page=0&size=10` → `{ "items": [ { "id", "title", "message", "link", "read", "createdAt" } ], "unreadCount", "page", "size", "totalElements", "totalPages" }` mới nhất trước (size tối đa 50).
- `PATCH /api/notifications/{id}/read` → 200; `PATCH /api/notifications/read-all` → 200. Chỉ thao tác trên thông báo của chính mình.
- Cả hai vai trò MEMBER và ADMIN đều dùng được.

Tạo thông báo bằng một `NotificationService.notifyUser(Users, title, message, link)`:
- Khi đơn được tạo / đổi trạng thái / hủy → thông báo cho **khách**, link `/orders/{id}`. Đặt lệnh gọi **bên trong `OrderEmailService`** (các hàm gửi mail đơn hàng đã có), không sửa các service đơn hàng khác.
- Khi có đơn mới → thông báo cho **tất cả admin**, link `/admin/orders/{id}`.
- Khi khách nhắn tin cho shop → thông báo cho admin, link `/admin/messages`; khi admin trả lời → thông báo cho khách, link `/messages`. Đặt lệnh gọi ở service tin nhắn **sau khi** nhánh `messages` được merge (nếu chưa có thì bỏ qua và ghi chú trong báo cáo).
- Lỗi khi tạo thông báo **không được** làm hỏng thao tác chính (try/catch).

## 3. Sổ địa chỉ (feature/addresses)

Entity `Address`: user, receiverName, phone, addressLine, isDefault, createdAt. Tối đa 10 địa chỉ mỗi người.

`MEMBER`:
- `GET /api/addresses` → `[ { "id", "receiverName", "phone", "addressLine", "isDefault" } ]` (mặc định lên đầu).
- `POST /api/addresses` body `{ "receiverName", "phone", "addressLine", "isDefault"? }` → 201. Địa chỉ đầu tiên tự là mặc định. Kiểm tra SĐT 10 số bắt đầu bằng 0 (dùng lại `OrderStatusRules` phần phone nếu có, hoặc viết hàm nhỏ trong `Util`).
- `PATCH /api/addresses/{id}` (sửa một phần), `DELETE /api/addresses/{id}` (xóa địa chỉ mặc định thì địa chỉ cũ nhất còn lại thành mặc định), `PATCH /api/addresses/{id}/default`.
- Chỉ thao tác trên địa chỉ của mình (không phải của mình → 404).

> Việc cho phép `POST /api/orders` nhận `addressId` nằm ở nhánh `voucher-settings` (mục 7).

## 4. Đăng nhập Google (feature/google-login)

Cấu hình `google.client-id` (mặc định rỗng, đọc bằng `@Value`).
- `GET /api/auth/google/config` (public) → `{ "clientId": "..." }` (rỗng nếu chưa cấu hình).
- `POST /api/auth/google` (public) body `{ "idToken" }`: kiểm tra token bằng `https://oauth2.googleapis.com/tokeninfo?id_token=...` (dùng `RestTemplate`/`HttpURLConnection`, không thêm thư viện): `aud` phải bằng `google.client-id`, `email_verified` phải `true`. Có tài khoản cùng email thì dùng; chưa có thì tạo mới (tên theo Google, mật khẩu ngẫu nhiên đã băm, `is_account_enabled = true`, role MEMBER, status ACTIVE). Tài khoản `BANNED` → 400. Thành công: đặt cookie `token` **y hệt đăng nhập thường** (xem `LoginController`) và trả `{ "message": "Login successfully" }`.
- Chưa cấu hình `google.client-id` → 400 "Đăng nhập Google chưa được cấu hình".
- Thêm hai đường dẫn vào `PublicEndPoints`. Có unit test (không cần mạng) cho phần đọc/kiểm tra nội dung phản hồi nếu tách ra hàm riêng.

## 5. Quản trị bổ sung (feature/admin-extras)

`ADMIN`:
- `GET /api/admin/reviews?productId=&rating=&page=0&size=20` → `{ "items": [ { "reviewId", "productId", "productName", "userName", "userEmail", "rating", "comment", "createdAt" } ], "page", "size", "totalElements", "totalPages" }` mới nhất trước (size tối đa 100).
- `DELETE /api/admin/reviews/{id}` → 204.
- `GET /api/admin/products/{id}` → chi tiết **kể cả sản phẩm đang ẩn**: cùng dạng `AdminProductDTO` hiện có nhưng đầy đủ `images[{id,url}]`, `attributes[{name,value,unit}]`, `category`, `isActive`, `quantity`, `minOrderQty`, `datasheetUrl`...
- `PATCH /api/admin/products/{id}`: cho phép gửi thêm `isActive` (true/false) trong `data` để **hiện lại** hoặc ẩn sản phẩm.
- `DELETE /api/admin/products/{id}` giữ nguyên (ẩn).

## 6. Giá theo bậc và số lượng đặt tối thiểu (feature/price-tiers)

Entity `PriceTier`: product, minQty (>= 2), unitPrice (> 0, nhỏ hơn giá gốc); duy nhất `(product, minQty)`.

Quy tắc:
- **Giá áp dụng** cho số lượng `q` = `unitPrice` của bậc có `minQty` lớn nhất mà `minQty <= q`; không có bậc nào thì dùng giá gốc.
- **MOQ**: số lượng trong giỏ và khi đặt phải `>= minOrderQty` của sản phẩm (mặc định 1). Thêm vào giỏ với số lượng nhỏ hơn MOQ thì **tự nâng lên MOQ** khi sản phẩm chưa có trong giỏ; còn khi **sửa số lượng** xuống dưới MOQ → 400 (`CART_BELOW_MIN_ORDER`). Khi đặt hàng, dòng nào dưới MOQ → 400.

API thay đổi (chỉ **thêm** khóa, không đổi khóa cũ):
- `GET /api/products/{id}` thêm `priceTiers: [ { "minQty", "unitPrice" } ]` sắp xếp tăng dần theo `minQty` (rỗng nếu không có), `minOrderQty` đã có.
- `GET /api/cart`: mỗi item thêm `minOrderQty`, `priceTiers`; `unitPrice` và `lineTotal` tính theo **giá áp dụng** cho số lượng hiện tại; `totalPrice` cộng theo đó.
- `POST /api/orders`: giá từng dòng theo giá áp dụng (lưu snapshot vào `OrderDetail.price` như hiện tại).
- Admin: `data` của `POST/PATCH /api/admin/products` thêm `priceTiers: [ { "minQty", "unitPrice" } ]` (gửi thì **thay toàn bộ** các bậc; kiểm tra hợp lệ: `minQty` không trùng, tăng dần thì giá giảm dần, giá bậc < giá gốc). `AdminProductDTO` trả thêm `priceTiers`.

## 7. Mã giảm giá, địa chỉ khi đặt hàng, cài đặt cửa hàng (feature/voucher-settings)

Làm **sau** khi `price-tiers` đã merge (cùng sửa luồng tính tiền của đơn hàng).

**Voucher** — entity `Voucher`: code (duy nhất, viết hoa, 3–30 ký tự chữ/số/gạch), type (`PERCENT` | `FIXED`), value, minOrderAmount (mặc định 0), maxDiscount (null = không giới hạn, chỉ dùng cho PERCENT), startAt, endAt, usageLimit (null = không giới hạn), usedCount, isActive.
- Admin: `GET /api/admin/vouchers?page=&size=` → `{ "items": [...], "page", "size", "totalElements", "totalPages" }` (mỗi item đủ các trường trên + `id`); `POST /api/admin/vouchers`; `PATCH /api/admin/vouchers/{id}`; `DELETE /api/admin/vouchers/{id}` (đặt `isActive=false`).
- Member: `POST /api/vouchers/validate` body `{ "code", "subtotal" }` → `{ "valid": true|false, "discountAmount", "message" }` (không ném lỗi 400 khi mã sai; trả `valid:false` kèm lý do tiếng Việt: không tồn tại, chưa đến/hết hạn, hết lượt, chưa đạt đơn tối thiểu).
- Giảm giá: PERCENT = `subtotal * value / 100` (làm tròn xuống, tối đa `maxDiscount`); FIXED = `value`; không vượt quá `subtotal`. **Phí ship không được giảm.**
- `POST /api/orders` nhận thêm `voucherCode` (tùy chọn). Server tính lại, kiểm tra trong cùng transaction, tăng `usedCount`; **hủy đơn thì giảm lại `usedCount`**. `Order` thêm `voucherCode`, `discountAmount` (mặc định 0). `OrderDTO` trả thêm hai trường này. `total = subtotal − discount + shippingFee`.

**Địa chỉ khi đặt hàng:** `POST /api/orders` nhận thêm `addressId` (tùy chọn). Có `addressId` (thuộc về chính người đặt, nếu không → 404) thì lấy tên/SĐT/địa chỉ từ đó và **bỏ qua** `receiverName/receiverPhone/shippingAddress` gửi kèm; không có thì bắt buộc nhập như hiện tại.

**Cài đặt cửa hàng** — entity `Setting` (key, value). `SettingsService` đọc từ DB, **không có thì dùng giá trị cấu hình mặc định** (`shop.shipping-fee`, `shop.free-ship-threshold`, `shop.low-stock-threshold`, `shop.bank.*`).
- Admin: `GET /api/admin/settings` → `{ "shippingFee", "freeShipThreshold", "lowStockThreshold", "bank": { "name", "account", "owner" } }`; `PATCH /api/admin/settings` (gửi trường nào sửa trường đó; kiểm tra số >= 0).
- Public: `GET /api/settings/public` → `{ "shippingFee", "freeShipThreshold", "lowStockThreshold" }`.
- Thay các `@Value` đang dùng cho phí ship, ngưỡng miễn phí, ngưỡng sắp hết hàng, thông tin ngân hàng bằng `SettingsService` (đơn hàng, thông tin chuyển khoản, ánh xạ sản phẩm, dashboard).

## 8. Phân việc frontend

| Nhánh | Việc |
|---|---|
| `feature/fe-messages` | Trang chat của khách `/messages` (polling 10 giây), trang `/admin/messages` (danh sách hội thoại + khung chat), chuông thông báo trong Header (danh sách, đánh dấu đã đọc, đếm chưa đọc, polling 30 giây), badge tin nhắn chưa đọc |
| `feature/fe-checkout-extras` | Sổ địa chỉ trong `/profile`, chọn địa chỉ + nhập mã giảm giá ở `/checkout` (dùng `validate`, hiện giảm giá và tổng mới, phí ship lấy từ `/api/settings/public`), hiển thị giảm giá ở chi tiết đơn, trang admin `/admin/vouchers` và `/admin/settings` |
| `feature/fe-catalog-extras` | Bảng giá theo bậc ở trang sản phẩm, hiển thị giá áp dụng và MOQ trong giỏ, form admin sản phẩm thêm bậc giá + công tắc ẩn/hiện + sửa được sản phẩm đang ẩn (dùng `GET /api/admin/products/{id}`), trang admin `/admin/reviews` |
| `feature/fe-theme` | Chế độ tối (Tailwind `darkMode: 'class'`, nút chuyển trong Header, nhớ lựa chọn, theo bảng màu tối ở REQUIREMENTS mục 9.3), nút "Đăng nhập bằng Google" ở trang đăng nhập (chỉ hiện khi `GET /api/auth/google/config` trả `clientId` khác rỗng; dùng Google Identity Services bằng thẻ script, không thêm thư viện npm) |
