# SaleProject – Tài liệu yêu cầu nghiệp vụ & chức năng (Trang bán hàng)

> Phiên bản: 0.2 (đã cập nhật theo các quyết định của chủ dự án) · Ngày: 2026-11-21
> Phạm vi: website bán **linh kiện điện tử** (B2C, 1 shop duy nhất), backend Spring Boot + MySQL, FE tách riêng (React, `localhost:5173`).
> Mục đích: thống nhất **làm cái gì** trước khi code. Các mục đánh dấu **[Cần chốt]** là giả định của tôi, bạn cần xác nhận hoặc sửa.

## 0. Các quyết định đã chốt

| # | Nội dung | Quyết định |
|---|---|---|
| D1 | Loại hàng | **Linh kiện điện tử** (vi điều khiển, cảm biến, điện trở, tụ điện, module, connector, dụng cụ...). Không có size/màu; thay bằng **thông số kỹ thuật** |
| D2 | Thanh toán | **COD + chuyển khoản (VietQR) + VNPay** (VNPay dùng môi trường sandbox) |
| D3 | Đặt hàng | **Bắt buộc đăng nhập**, không có khách vãng lai |
| D4 | Mục đích | **Đồ án môn học**, không vận hành thật. Chạy local/demo, VNPay sandbox, bỏ qua thủ tục pháp lý/thuế |
| D5 | Giao diện | Phong cách "công nghệ – kỹ thuật", màu và hiệu ứng theo mục 9 |
| D6 | Vị trí FE | FE React **nằm cùng repo** này, thư mục `frontend/` ngang hàng với backend `backend/`. Không có repo FE riêng nên API được thiết kế mới, chỉ giữ tương thích với `login`, `register`, `verify` đã có |
| D7 | Cách viết code | Viết theo **trình độ fresher/junior**: cú pháp đơn giản, dễ đọc, dễ giải thích. Chi tiết ở mục 12.1 |
| D8 | Quy trình làm việc | Làm theo mô hình **orchestrator**: tự chia nhánh, tự commit, tự chờ và tự merge **ở local**; commit đúng chuẩn và **không có co-author**. Chi tiết ở mục 12.2 |

**Cấu trúc repo:**
```
d:\SaleProject\
├── backend\      # backend Spring Boot (cổng 8080)
├── frontend\      # FE React + Vite + TypeScript (cổng 5173)
└── docs\          # tài liệu (file này)
```

**Ghi chú kỹ thuật cho FE ↔ BE:**
- Token đăng nhập nằm trong cookie `HttpOnly`, nên mọi lời gọi API từ FE phải bật gửi cookie (`credentials: 'include'`).
- `localhost:5173` và `localhost:8080` cùng "site" nên cookie `SameSite=Lax` vẫn hoạt động; CORS backend đã cho phép origin `http://localhost:5173` kèm credentials.
- Có thể dùng proxy của Vite (`/api` → `localhost:8080`) để FE gọi cùng origin, tránh phải xử lý CORS khi phát triển.
- Công nghệ FE đề xuất: React 18 + Vite + TypeScript, React Router, một thư viện gọi API (axios hoặc fetch), Tailwind CSS cho bảng màu ở mục 9 **[Cần chốt nếu bạn muốn thư viện khác]**.

---

## 1. Mục tiêu & phạm vi

### 1.1 Mục tiêu
- Cho khách xem, tìm, chọn và **mua sản phẩm online**; cho chủ shop **quản lý sản phẩm, đơn hàng, người dùng**.
- Luồng mua hoàn chỉnh: xem sản phẩm → giỏ hàng → đặt hàng → thanh toán → giao hàng → đánh giá.

### 1.2 Ngoài phạm vi
- Nhiều người bán (marketplace), sàn nhiều shop.
- Khách vãng lai đặt hàng không cần tài khoản (đã chốt D3).
- Chương trình tích điểm, affiliate, livestream.
- App mobile native.
- Đa ngôn ngữ, đa tiền tệ (chỉ tiếng Việt, VND).
- Trả hàng/hoàn tiền tự động qua cổng thanh toán (nếu cần thì nhân viên bán hàng làm tay).
- Vận hành thật: domain, hosting, HTTPS production, đăng ký kinh doanh, thuế (đã chốt D4).
- Tích hợp API vận chuyển thật (GHN/GHTK): chỉ nhập mã vận đơn tay.

### 1.3 Thuật ngữ
| Từ | Nghĩa |
|---|---|
| Guest | Người chưa đăng nhập |
| Member | Khách đã đăng ký và xác thực email |
| Admin | Chủ shop / quản trị viên (chỉ quản lý và quản trị) |
| SKU | Một sản phẩm cụ thể có thể bán và tính tồn kho |
| COD | Thanh toán khi nhận hàng |

---

## 2. Người dùng & phân quyền

| Vai trò | Mô tả | Hiện trạng trong code |
|---|---|---|
| Guest | Xem danh mục, xem/tìm sản phẩm, đăng ký, đăng nhập, quên mật khẩu | Có (các API public). Enum `GUEST` có nhưng chưa dùng |
| Member | Mọi quyền Guest + giỏ hàng, đặt hàng, yêu thích, đánh giá, hồ sơ, nhắn tin | Có phần lớn |
| Admin | Quản lý sản phẩm, danh mục, kho, người dùng, cài đặt, thống kê; chỉ xem và hủy đơn hàng; không làm việc bán hàng, kỹ thuật | Có sản phẩm + khóa user; **thiếu** quản lý đơn hàng và danh mục |

**Quy tắc phân quyền**
- Quyền kiểm tra ở **backend** (`@PreAuthorize`), không chỉ ẩn nút ở FE.
- Member chỉ xem/sửa được **dữ liệu của chính mình** (giỏ, đơn, hồ sơ, tin nhắn).
- User bị `BANNED` không đăng nhập được và không đặt hàng được.

---

## 3. Yêu cầu chức năng

Ký hiệu ưu tiên: **M** = bắt buộc (MVP), **S** = nên có, **C** = có thể làm sau.
Trạng thái: ✅ đã có · 🟡 có nhưng cần sửa · ❌ chưa có.

### 3.1 Tài khoản & xác thực

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| AUTH-01 | Đăng ký bằng email, tên, mật khẩu, xác nhận mật khẩu | M | ✅ |
| AUTH-02 | Mật khẩu phải có chữ hoa, chữ thường, số, ký tự đặc biệt; lưu dạng băm BCrypt | M | 🟡 (có mã lỗi, cần kiểm tra thật sự trong DTO) |
| AUTH-03 | Gửi email xác thực, link hết hạn sau 30 phút; đăng nhập khi chưa xác thực thì gửi lại link | M | 🟡 (link verify đang hardcode `localhost:8080` ở `LoginServices`; token sai gây lỗi 500) |
| AUTH-04 | Đăng nhập trả JWT trong cookie `HttpOnly`, hết hạn 1 giờ | M | ✅ |
| AUTH-05 | Đăng xuất (xóa cookie) | M | ❌ |
| AUTH-06 | Quên mật khẩu bằng OTP 6 số qua email, OTP hết hạn 2 phút, giới hạn số lần thử | M | 🟡 (chưa giới hạn thử; endpoint đang bị chặn bởi auth) |
| AUTH-07 | Đổi mật khẩu (nhập mật khẩu cũ, mật khẩu mới ≠ cũ) | M | ✅ |
| AUTH-08 | Admin khóa / mở khóa tài khoản | M | ✅ |
| AUTH-09 | Làm mới token (refresh) | C | ❌ |
| AUTH-10 | Đăng nhập Google (OAuth2) | C | ❌ (đã có dependency `oauth2-client`) |

**Tiêu chí chấp nhận (AUTH-03):** đăng ký → nhận email → bấm link → tài khoản `enabled`, role `MEMBER`, được chuyển về FE `/common/login?verified=true`. Token không tồn tại hoặc hết hạn → trả lỗi 400 rõ ràng, không lỗi 500.

### 3.2 Hồ sơ cá nhân

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| PRO-01 | Xem hồ sơ: email, tên, địa chỉ, số điện thoại | M | ✅ |
| PRO-02 | Cập nhật tên, địa chỉ, số điện thoại (validate định dạng số VN) | M | 🟡 |
| PRO-03 | Quản lý **nhiều địa chỉ giao hàng**, chọn địa chỉ mặc định | S | ❌ |
| PRO-04 | Ảnh đại diện (Cloudinary) | C | ❌ (bảng `Images` có cột `user_id` nhưng chưa dùng) |

### 3.3 Danh mục & sản phẩm (phía khách)

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| CAT-01 | Xem danh sách danh mục | M | ✅ |
| CAT-02 | Xem sản phẩm theo danh mục | M | ✅ |
| PRD-01 | Danh sách sản phẩm có **phân trang** (mặc định 12/trang) | M | ❌ (đang trả toàn bộ) |
| PRD-02 | Trang chi tiết: tên, giá, mô tả, danh mục, ảnh, tồn kho, điểm đánh giá trung bình, danh sách đánh giá | M | 🟡 (chưa có đánh giá) |
| PRD-03 | Trang chủ: sản phẩm nổi bật / bán chạy / mới nhất | S | 🟡 (`topProducts` chỉ lấy 5 dòng đầu, chưa có tiêu chí) |
| PRD-04 | Tìm theo tên (không phân biệt hoa thường, hỗ trợ tiếng Việt có dấu) | M | 🟡 (có API nhưng đang bị chặn đăng nhập, trả thẳng entity) |
| PRD-05 | Lọc theo danh mục, khoảng giá, hãng sản xuất, còn hàng; sắp xếp theo giá, tên, mới nhất; **kết hợp được nhiều điều kiện cùng lúc** | M | 🟡 (4 API sắp xếp tách rời, không lọc kết hợp) |
| PRD-06 | Hiển thị trạng thái: còn hàng / sắp hết / hết hàng | M | ❌ |
| PRD-07 | **Thông số kỹ thuật** của từng sản phẩm, hiển thị dạng bảng (ví dụ điện trở: giá trị, công suất, sai số, kiểu chân; vi điều khiển: lõi, tần số, flash, điện áp) | M | ❌ |
| PRD-08 | **Lọc theo thông số kỹ thuật** (parametric filter) trong từng danh mục, ví dụ lọc "điện áp 3.3V" + "kiểu chân SMD" | S | ❌ |
| PRD-09 | Mã linh kiện (part number), hãng sản xuất, mã SKU, liên kết **datasheet** (PDF/URL), kiểu đóng gói | M | ❌ |
| PRD-10 | Danh mục dạng **cây** (cha – con), ví dụ *Linh kiện thụ động → Điện trở* | S | ❌ |
| PRD-11 | Số lượng đặt tối thiểu (MOQ) và bội số đóng gói (ví dụ bán theo cuộn 100 con) | C | ❌ |
| PRD-12 | Giá theo bậc số lượng (mua càng nhiều càng rẻ) | C | ❌ |
| PRD-13 | Tìm theo **mã linh kiện** và theo tên (ví dụ gõ `ESP32` hoặc `10k`) | M | ❌ |
| PRD-14 | Sản phẩm liên quan, đã xem gần đây | C | ❌ |

> Với linh kiện điện tử, người mua thường tìm theo **mã và thông số**, ít khi theo tên chung. Vì vậy PRD-07, PRD-09, PRD-13 là bắt buộc, còn biến thể size/màu không cần.

### 3.4 Yêu thích & đánh giá

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| FAV-01 | Bật/tắt yêu thích một sản phẩm | S | 🟡 (API trả `null` khi thêm mới) |
| FAV-02 | Xem danh sách sản phẩm yêu thích | S | ❌ |
| REV-01 | Chỉ Member **đã mua và nhận hàng** sản phẩm đó mới được đánh giá | S | ❌ (hiện ai cũng đánh giá được) |
| REV-02 | Đánh giá 1–5 sao + bình luận; mỗi user chỉ 1 đánh giá cho mỗi sản phẩm, được sửa/xóa của mình | S | 🟡 (chỉ thêm, không chặn trùng) |
| REV-03 | Hiển thị điểm trung bình và số lượt đánh giá | S | ❌ |
| REV-04 | Admin ẩn/xóa đánh giá vi phạm | C | ❌ |

### 3.5 Giỏ hàng

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| CART-01 | Thêm sản phẩm vào giỏ; nếu đã có thì cộng dồn số lượng | M | 🟡 (luôn +1, bỏ qua số lượng client gửi) |
| CART-02 | Xem giỏ: ảnh, tên, đơn giá, số lượng, thành tiền, tổng tiền | M | ❌ |
| CART-03 | Đổi số lượng, xóa một dòng, xóa cả giỏ | M | ❌ |
| CART-04 | Không cho số lượng vượt tồn kho; báo lỗi rõ ràng | M | ❌ |
| CART-05 | Giá hiển thị trong giỏ luôn lấy **giá hiện tại** từ DB, không tin giá client gửi | M | ❌ |
| CART-06 | Giỏ hàng **không giữ hàng** (không trừ tồn kho) | M | — (quy tắc nghiệp vụ) |
| CART-07 | Sản phẩm bị xóa hoặc hết hàng trong giỏ thì báo cho khách khi xem giỏ | S | ❌ |
| CART-08 | Hiện số lượng trên biểu tượng giỏ ở header | S | ❌ |

> Lỗi hiện tại: `ShoppingCartRepository.FindByUser_Id` trả **một** dòng cho cả giỏ trong khi user có nhiều dòng → cần đổi sang trả danh sách.

### 3.6 Đặt hàng & thanh toán

**Luồng chính:** giỏ hàng → chọn địa chỉ + phương thức thanh toán → xem lại đơn → đặt hàng → (thanh toán online nếu chọn) → nhận email xác nhận.

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| ORD-00 | **Bắt buộc đăng nhập** (và email đã xác thực) mới được đặt hàng | M | ✅ (các API đã yêu cầu `MEMBER`) |
| ORD-01 | Đặt hàng từ **toàn bộ giỏ** (hoặc các dòng được chọn), tạo 1 đơn có nhiều dòng chi tiết | M | 🟡 (hiện chỉ tạo 1 dòng, số lượng cứng = 10) |
| ORD-02 | **Server tự tính tổng tiền** từ giá trong DB; không nhận `total_price` từ client | M | ❌ (hiện nhận từ client) |
| ORD-03 | Lưu **ảnh chụp giá** tại thời điểm mua vào chi tiết đơn (đổi giá sau không ảnh hưởng đơn cũ) | M | ✅ (`OrderDetail.price`) |
| ORD-04 | Kiểm tra tồn kho và **trừ kho trong cùng một transaction** khi đặt hàng; hai người mua cùng lúc món cuối cùng thì chỉ một người thành công | M | ❌ |
| ORD-05 | Lưu thông tin giao hàng của **đơn** (tên người nhận, SĐT, địa chỉ) | M | ❌ (`Shipping` hiện gắn với sản phẩm, SĐT kiểu `int`) |
| ORD-06 | Phí vận chuyển: bảng phí cố định theo vùng/tổng tiền **[Cần chốt]** | S | ❌ |
| ORD-07 | Mã giảm giá / voucher | C | ❌ |
| ORD-08 | Xem lịch sử đơn hàng của mình, xem chi tiết một đơn | M | ❌ |
| ORD-09 | Member **tự hủy đơn** khi đơn còn ở trạng thái chờ xác nhận; hủy thì hoàn lại tồn kho | M | ❌ |
| ORD-10 | Gửi email xác nhận đơn và email khi đổi trạng thái | S | ❌ |
| ORD-11 | Mỗi đơn có mã đơn dễ đọc (ví dụ `DH20261121-0001`) | S | ❌ |
| ORD-12 | Đặt hàng phải xử lý trùng lặp: bấm đúp không tạo 2 đơn | S | ❌ |

**Vòng đời trạng thái đơn hàng** (đề xuất, thay cho enum hiện tại `ACTIVE/PENDING/CANCEL`):

```
PENDING ──xác nhận──> CONFIRMED ──giao cho ĐVVC──> SHIPPING ──giao xong──> DELIVERED
   │                       │
   └──────── hủy ──────────┴──> CANCELLED   (hoàn lại tồn kho)
```
- Chỉ cho phép các bước chuyển hợp lệ ở trên; chuyển sai trả lỗi 400.
- Mọi lần đổi trạng thái ghi vào **lịch sử** (ai đổi, lúc nào, từ → sang), chỉ thêm, không sửa.
- Đơn đã `SHIPPING` thì Member không tự hủy được; nhân viên bán hàng xử lý tay.
- Giao không thành công (`SHIPPING`): nhân viên ghi lý do rồi chọn **giao lại** (về `READY`, vẫn giữ hàng) hoặc **hủy đơn** (hàng về kho).
- Đơn hủy mà đã thu tiền thì hiện số tiền cần hoàn cho tới khi lập phiếu hoàn đủ.
- Số tháng bảo hành được chốt vào dòng hàng lúc bán; sửa sản phẩm sau đó không ảnh hưởng đơn cũ.
- Hoàn tiền bảo hành phải gắn với đơn, không vượt số tiền đã thu và tự lập phiếu hoàn.

**Quy tắc tồn kho (đề xuất):**
- Thêm vào giỏ **không** trừ kho.
- Trừ kho **khi đặt hàng thành công**, trong cùng transaction với việc tạo đơn.
- Đơn hủy → cộng lại kho. Đơn thanh toán online thất bại/hết hạn → hủy và hoàn kho.

**Phương thức thanh toán:**

| ID | Phương thức | Ưu tiên |
|---|---|---|
| PAY-01 | COD – thanh toán khi nhận hàng | M |
| PAY-02 | Chuyển khoản ngân hàng bằng mã **VietQR**, nội dung chuyển khoản là mã đơn; **nhân viên bán hàng xác nhận tay** đã nhận tiền | M |
| PAY-03 | **VNPay** (sandbox): chuyển hướng sang cổng VNPay, nhận kết quả, tự cập nhật đơn | M |

- Mỗi đơn có `payment_method` (`COD`, `BANK_TRANSFER`, `VNPAY`) và `payment_status` riêng: `UNPAID`, `PAID`, `FAILED`, `REFUNDED`.
- Đơn COD: trạng thái thanh toán là `UNPAID` cho đến khi giao xong, nhân viên bán hàng đánh dấu `PAID` khi đã thu tiền.

**Luồng VNPay (PAY-03):**
1. Member đặt hàng chọn VNPay → hệ thống tạo đơn `PENDING` + `UNPAID`, trừ kho, rồi tạo URL thanh toán có chữ ký `vnp_SecureHash` (HMAC-SHA512 với hash secret) và chuyển hướng sang VNPay.
2. VNPay chuyển người dùng về **Return URL** (FE): trang này **chỉ để hiển thị** kết quả cho khách.
3. VNPay gọi **IPN** (server → server) tới backend. **Chỉ IPN mới được cập nhật trạng thái đơn.** Backend phải: kiểm tra lại chữ ký, kiểm tra đơn tồn tại, kiểm tra **số tiền khớp**, kiểm tra đơn chưa xử lý (chống xử lý trùng), rồi trả JSON `RspCode`/`Message` theo đúng quy định VNPay.
4. Thành công (`vnp_ResponseCode = 00` và `vnp_TransactionStatus = 00`) → `PAID`. Thất bại hoặc khách hủy → `FAILED`, hủy đơn và hoàn lại kho.
5. Đơn VNPay chưa thanh toán sau **15 phút** tự động hủy và hoàn kho (job định kỳ).

Lưu ý khi làm đồ án:
- IPN cần URL **công khai**; máy chạy `localhost` không nhận được. Khi demo cần công cụ tạo tunnel (như ngrok) và cấu hình URL IPN trong trang quản trị sandbox VNPay.
- Hash secret và mã merchant (TMN code) đặt trong biến môi trường, không commit.
- Chi tiết định dạng tham số (ví dụ quy đổi số tiền, định dạng ngày) phải **đối chiếu tài liệu VNPay chính thức** lúc code; kết quả tìm hiểu của tôi chưa có tài liệu Java/Spring chính thức.

**Luồng chuyển khoản VietQR (PAY-02):** đơn tạo ở `PENDING` + `UNPAID`, hiển thị mã QR và nội dung chuyển khoản (mã đơn). Nhân viên bán hàng đối chiếu sao kê, bấm "Đã nhận tiền" → `PAID`, rồi mới xác nhận đơn. Quá 24 giờ chưa thanh toán thì hủy đơn **[Cần chốt]**.

### 3.7 Vận chuyển

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| SHP-01 | Nhân viên bán hàng nhập đơn vị vận chuyển và mã vận đơn khi chuyển đơn sang `SHIPPING` | M |
| SHP-02 | Khách xem được đơn vị vận chuyển, mã vận đơn, ngày giao dự kiến trong chi tiết đơn | S |
| SHP-03 | Tích hợp API GHN/GHTK tự tạo vận đơn và theo dõi | C |

### 3.8 Nhắn tin hỗ trợ

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| MSG-01 | Member nhắn cho shop (Admin) và xem hội thoại của mình, **cả tin gửi lẫn tin nhận** | C | 🟡 (chỉ lấy tin mình gửi; thời gian do client gửi lên) |
| MSG-02 | Thời gian tin nhắn do server đặt | C | ❌ |
| MSG-03 | Chat thời gian thực (WebSocket) | C | ❌ |

### 3.9 Thông báo

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| NTF-01 | Email: xác thực tài khoản, OTP, xác nhận đơn, đổi trạng thái đơn | M/S |
| NTF-02 | Thông báo trong web (chuông) cho đơn hàng và tin nhắn | C |

### 3.10 Quản trị (Admin)

| ID | Yêu cầu | Ưu tiên | Trạng thái |
|---|---|---|---|
| ADM-01 | Thêm sản phẩm: tên, giá, tồn kho, mô tả, danh mục, **≥ 4 ảnh** | M | ✅ |
| ADM-02 | Sửa sản phẩm; khi sửa không bắt buộc tải lại toàn bộ ảnh; xóa từng ảnh | M | 🟡 (đang xóa hết ảnh cũ khi gửi ảnh mới, không kiểm tra danh mục) |
| ADM-03 | Xóa sản phẩm; sản phẩm đã có trong đơn thì **ẩn** (soft delete) thay vì xóa cứng | M | 🟡 (xóa cứng, sẽ lỗi khóa ngoại nếu đã có đơn) |
| ADM-04 | Quản lý danh mục: thêm, sửa, xóa (không xóa khi còn sản phẩm) | M | ❌ (chỉ xem) |
| ADM-05 | Danh sách đơn hàng: lọc theo trạng thái, ngày, tìm theo mã đơn/SĐT; phân trang | M | ❌ |
| ADM-06 | Xem chi tiết đơn; Admin chỉ hủy đơn, nhân viên bán hàng đổi trạng thái theo đúng vòng đời | M | ❌ |
| ADM-07 | Danh sách người dùng, khóa/mở khóa | M | 🟡 (đang trả cả mật khẩu băm, token, OTP) |
| ADM-08 | Dashboard: doanh thu theo ngày/tháng, số đơn theo trạng thái, top sản phẩm bán chạy, sản phẩm sắp hết hàng | S | ❌ |
| ADM-09 | Cảnh báo tồn kho thấp (ngưỡng cấu hình) | S | ❌ |
| ADM-10 | Quản lý đánh giá, tin nhắn | C | ❌ |

---

## 4. Quy tắc nghiệp vụ (tóm tắt)

1. Giá và tổng tiền luôn do **server tính** từ DB.
2. Tiền VND dùng kiểu số thập phân chính xác (`BigDecimal`/`DECIMAL`), **không dùng `Double`**.
3. Số lượng đặt phải ≥ 1 và ≤ tồn kho tại thời điểm đặt.
4. Một người dùng chỉ có một đánh giá cho mỗi sản phẩm, và chỉ đánh giá khi đã nhận hàng.
5. Đơn đã tạo là **bất biến** về giá và địa chỉ; chỉ đổi trạng thái.
6. Không xóa cứng dữ liệu đã nằm trong đơn hàng (sản phẩm, địa chỉ).
7. Tài khoản `BANNED` không đăng nhập, không đặt hàng; đơn đang xử lý vẫn giữ nguyên.
8. Email phải được xác thực mới đặt hàng được.
9. OTP chỉ dùng một lần, hết hạn sau 2 phút, sai quá 5 lần thì khóa OTP đó.

---

## 5. Yêu cầu phi chức năng

| Nhóm | Yêu cầu |
|---|---|
| Bảo mật | Mật khẩu BCrypt; JWT secret và mọi khóa (DB, Cloudinary, Gmail) lấy từ **biến môi trường/file cấu hình ngoài git**; không trả entity có dữ liệu nhạy cảm; không ghi token/mật khẩu vào log; bật HTTPS và cookie `Secure` ở production; giới hạn tần suất (rate limit) cho login, OTP, đăng ký |
| Kiểm soát truy cập | Kiểm tra quyền sở hữu (IDOR): Member A không đọc được đơn/giỏ của B |
| Dữ liệu vào | Validate đầu vào bằng Bean Validation; chặn file upload không phải ảnh, giới hạn dung lượng (ví dụ 5 MB/ảnh) |
| Hiệu năng | Danh sách sản phẩm có phân trang; trang danh sách phản hồi < 500 ms với 10.000 sản phẩm; tránh truy vấn N+1; đánh index cho `email`, `category_id`, `product_name`, `user_id` |
| Toàn vẹn dữ liệu | Đặt hàng, hủy đơn chạy trong transaction; dùng khóa tối ưu/bi quan hoặc cập nhật có điều kiện để chống bán quá tồn kho |
| Xử lý lỗi | Dùng `@ControllerAdvice` thống nhất; mã lỗi duy nhất cho từng lỗi; HTTP status đúng (không trả 200 kèm thông báo lỗi) |
| Khả dụng | Ghi log có cấp độ; endpoint health check |
| Khả năng bảo trì | Mỗi chức năng theo mô hình `Controller → Service (interface + impl) → Repository`, có DTO và Mapper (đang áp dụng dần) |
| Kiểm thử | Test đơn vị cho service cốt lõi (đặt hàng, tồn kho, đổi trạng thái); test tích hợp cho luồng đặt hàng |
| Giao diện | Responsive (điện thoại, máy tính bảng, máy tính); tiếng Việt, tiền hiển thị `1.250.000 ₫` |
| Pháp lý | Đồ án môn học nên chỉ cần hiển thị rõ giá, thông tin sản phẩm và có trang chính sách đổi trả/bảo mật mẫu. Thủ tục pháp lý thật (đăng ký kinh doanh, thuế, Nghị định 85/2021/NĐ-CP) nằm ngoài phạm vi, chỉ cần xem lại nếu sau này vận hành thật |
| Thanh toán | Mọi thông tin thẻ do VNPay xử lý, hệ thống **không** lưu số thẻ; kiểm tra chữ ký và số tiền ở IPN; IPN phải **idempotent** (gọi lại nhiều lần không đổi kết quả) |

---

## 6. Mô hình dữ liệu – điều chỉnh cần có

Các bảng hiện có: `Users`, `Category`, `Products`, `Images`, `Shopping_Cart`, `orders`, `OrderDetail`, `Reviews`, `Favourite_Products`, `Messages`, `Notifications`, `Shipping`.

| Vấn đề | Đề xuất |
|---|---|
| Giá, tổng tiền dùng `Double` | Chuyển sang `BigDecimal` / `DECIMAL(15,0)` |
| `orders.status` chỉ có `ACTIVE/PENDING/CANCEL` | Đổi sang vòng đời ở mục 3.6; thêm `payment_status`, `payment_method`, `order_code` |
| `orders` không có địa chỉ giao hàng | Thêm `receiver_name`, `receiver_phone`, `shipping_address` (lưu **bản sao** tại thời điểm đặt) |
| `Shipping` gắn với `Products`, `phone` kiểu `int` | Gắn với `orders`; `phone` kiểu chuỗi; thêm `tracking_code`, `shipping_fee` |
| Không có lịch sử trạng thái | Thêm bảng `order_status_history` (order, từ, sang, người đổi, thời gian, ghi chú) |
| `Products` không có cờ ẩn/xóa mềm | Thêm `is_active` / `deleted_at`, `created_at`, `sold_count` |
| `Products` thiếu thông tin linh kiện | Thêm `sku`, `part_number` (MPN), `manufacturer`, `package_type`, `datasheet_url`, `min_order_qty`; index cho `part_number`, `sku` |
| Chưa có thông số kỹ thuật | Thêm bảng `product_attributes` (`product_id`, `attr_name`, `attr_value`, `unit`) để hiển thị bảng thông số và lọc theo thông số. Với đồ án, cách này đơn giản hơn cột JSON |
| `Category` phẳng | Thêm `parent_id` để làm danh mục cây; thêm `slug` |
| Chưa có thanh toán | Thêm bảng `payments` (`order_id`, `method`, `status`, `amount`, `vnp_txn_ref`, `vnp_transaction_no`, `paid_at`, `raw_response`) |
| `Reviews` không ràng buộc duy nhất | Unique `(user_id, product_id)` |
| `Shopping_Cart` không ràng buộc duy nhất | Unique `(user_id, product_id)` |
| Không có địa chỉ nhiều bản ghi | Thêm bảng `addresses` (nếu làm PRO-03) |
| Enum lưu số (`Order.status` thiếu `@Enumerated`) | Dùng `@Enumerated(EnumType.STRING)` |
| Tên cột sai chính tả `otp_craeted_at` | Sửa thành `otp_created_at` (cần migrate) |
| Không có công cụ migrate DB | Dùng **Flyway** thay vì `ddl-auto` để quản lý schema |

---

## 7. Danh sách API đề xuất (REST)

Chuẩn hóa tiền tố `/api`, danh từ số nhiều, HTTP method đúng nghĩa, phân trang `?page=&size=&sort=`. **Giữ tương thích** với FE hiện có (`login`, `register`, `verify`) cho đến khi FE chuyển xong.

| Nhóm | Method + Đường dẫn | Quyền |
|---|---|---|
| Auth | `POST /api/login`, `POST /api/register`, `GET /api/verify`, `POST /api/logout`, `POST /api/sendOTP`, `PATCH /api/resetPass` | Public |
| Hồ sơ | `GET /api/profile`, `PATCH /api/updateProfile`, `PATCH /api/changePass` | Member |
| Danh mục | `GET /api/categories` (dạng cây) | Public |
| Sản phẩm | `GET /api/products?keyword=&categoryId=&manufacturer=&minPrice=&maxPrice=&inStock=&attr.<tên>=<giá trị>&sort=&page=&size=` | Public |
| | `GET /api/products/{id}` (kèm thông số kỹ thuật, datasheet) | Public |
| | `GET /api/products/top` | Public |
| | `GET /api/categories/{id}/filters` (danh sách thông số để lọc) | Public |
| Giỏ hàng | `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/{id}`, `DELETE /api/cart/items/{id}` | Member |
| Đơn hàng | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/{id}`, `PATCH /api/orders/{id}/cancel` | Member |
| Thanh toán | `POST /api/orders/{id}/vnpay-url` (tạo URL thanh toán VNPay) | Member |
| | `GET /api/payments/vnpay/return` (chỉ để hiển thị kết quả) | Public |
| | `GET /api/payments/vnpay/ipn` (VNPay gọi, cập nhật đơn) | Public, **bắt buộc kiểm tra chữ ký** |
| Yêu thích | `POST /api/favourites/{productId}` (bật/tắt), `GET /api/favourites` | Member |
| Đánh giá | `GET /api/products/{id}/reviews`, `POST /api/products/{id}/reviews`, `PATCH/DELETE /api/reviews/{id}` | Public / Member |
| Tin nhắn | `GET /api/messages`, `POST /api/messages` | Member / Admin |
| Admin – SP | `POST /api/admin/products`, `PATCH /api/admin/products/{id}`, `DELETE /api/admin/products/{id}` (kèm thông số kỹ thuật) | Admin |
| Admin – DM | `POST/PATCH/DELETE /api/admin/categories` | Admin |
| Admin – Đơn | `GET /api/admin/orders`, `GET /api/admin/orders/{id}`, `PATCH /api/admin/orders/{id}/status`, `PATCH /api/admin/orders/{id}/payment` (xác nhận đã nhận tiền) | Admin: xem, hủy; Sale: xem, đổi trạng thái, thanh toán |
| Admin – User | `GET /api/admin/users`, `PATCH /api/admin/users/{id}/ban`, `.../unban` | Admin |
| Admin – Thống kê | `GET /api/admin/dashboard` | Admin |

---

## 8. Các màn hình FE cần có

**Khách / Member:** Trang chủ · Danh sách sản phẩm (lọc, sắp xếp, phân trang) · Chi tiết sản phẩm (bảng thông số, datasheet) · Đăng ký · Đăng nhập · Quên mật khẩu · Giỏ hàng · Thanh toán (chọn địa chỉ + phương thức) · Màn hình VietQR · Kết quả thanh toán VNPay · Đặt hàng thành công · Lịch sử đơn hàng · Chi tiết đơn · Hồ sơ & đổi mật khẩu · Yêu thích · Chat hỗ trợ.

**Admin:** Dashboard · Sản phẩm (danh sách, thêm, sửa, nhập thông số) · Danh mục · Đơn hàng (danh sách, chi tiết, hủy đơn; đổi trạng thái và xác nhận thanh toán do nhân viên bán hàng) · Người dùng · Tin nhắn.

---

## 9. Định hướng giao diện (màu sắc & hiệu ứng)

### 9.1 Căn cứ
- Nguồn tìm được **không** nêu bảng màu của Digi-Key, Mouser, LCSC... nên tôi **không** sao chép màu của họ; bảng màu dưới đây là **đề xuất của tôi**, dựa trên các nguyên tắc chung.
- Các nguyên tắc rút ra: (1) **độ tương phản quan trọng hơn màu cụ thể**, nên dùng **một màu nhấn riêng cho hành động chính**, không dùng lẫn với màu thương hiệu; (2) chữ phải đạt tương phản WCAG tối thiểu **4.5:1** (chữ cỡ lớn 3:1); (3) chế độ tối phải được thiết kế và kiểm tra riêng; (4) người mua linh kiện chú trọng **thông số, tồn kho, giá** hơn là trang trí.
- Các con số "đổi màu nút tăng X% chuyển đổi" từ blog thương mại **không đáng tin**; đồ án không cần A/B test màu.

### 9.2 Phong cách chung
**"Kỹ thuật – sạch – nhiều thông tin"**: nền sáng, nhiều khoảng trắng, bảng thông số rõ ràng; header/footer màu xanh navy đậm gợi bảng mạch/kỹ thuật; chữ mã linh kiện dùng font đơn cách (monospace).

### 9.3 Bảng màu (chế độ sáng – mặc định)

| Vai trò | Màu | Mã | Tương phản (ước tính) |
|---|---|---|---|
| Nền trang | Xám xanh rất nhạt | `#F8FAFC` | — |
| Nền thẻ/khối | Trắng | `#FFFFFF` | — |
| Chữ chính | Slate đậm | `#0F172A` | 17:1 trên nền trang |
| Chữ phụ | Slate | `#475569` | 7.6:1 trên trắng |
| Thương hiệu (header, footer, tiêu đề) | Navy | `#0F2A43` | 14.7:1 với chữ trắng |
| **Màu nhấn – chỉ cho nút hành động chính** (Thêm vào giỏ, Đặt hàng) | Cam đậm | `#C2410C` (hover `#9A3412`) | 5.2:1 / 7.3:1 với chữ trắng |
| Thành công / còn hàng / PCB xanh lá | Xanh ngọc | `#047857` | 5.5:1 với chữ trắng |
| Cảnh báo / sắp hết hàng | Hổ phách | `#B45309` | 5.0:1 với chữ trắng |
| Lỗi / hết hàng / hủy | Đỏ | `#B91C1C` | 6.5:1 với chữ trắng |
| Thông tin / liên kết | Xanh dương | `#1D4ED8` | 6.7:1 với chữ trắng |

**Quy tắc:** cam chỉ dùng cho **một hành động chính trên mỗi màn hình**; xanh ngọc dùng cho trạng thái tích cực; không dùng màu làm tín hiệu duy nhất (luôn kèm chữ hoặc biểu tượng, vì người mù màu).

**Chế độ tối (mức ưu tiên C, làm sau):** nền `#0B1220`, chữ `#E2E8F0` (15:1), xanh ngọc sáng `#34D399` (9.7:1), cam sáng `#FB923C` (8.3:1).

> Chỉ số tương phản ở trên do tôi tính theo công thức WCAG; khi làm FE vẫn nên kiểm lại bằng công cụ kiểm tra tương phản.

### 9.4 Chữ
- Nội dung: **Inter** (hoặc Be Vietnam Pro, hỗ trợ tiếng Việt tốt).
- Mã linh kiện, thông số, giá: **JetBrains Mono** hoặc font đơn cách tương tự, để các số thẳng hàng trong bảng.

### 9.5 Hiệu ứng

| Vị trí | Hiệu ứng | Ghi chú |
|---|---|---|
| Thẻ sản phẩm | Khi rê chuột: nâng nhẹ 2 px + đổ bóng, ảnh phóng 1.03 | 150–200 ms |
| Nút | Đổi màu khi hover, hiệu ứng nhấn xuống khi bấm | Có viền focus rõ khi dùng bàn phím |
| Thêm vào giỏ | Nút chuyển sang trạng thái đang xử lý → dấu tích; số trên biểu tượng giỏ nảy nhẹ | Chỉ chạy **sau khi API trả thành công**; kèm thông báo chữ (toast) |
| Đang tải danh sách | **Skeleton** (khung xám nhấp nháy) thay vì vòng xoay | Mờ dần sang nội dung thật, 150–200 ms |
| Thông báo | Toast góc phải trên, tự tắt sau 3–4 giây | Dự án đã có sẵn `toast.js` / `toast.css` |
| Trang chi tiết | Thư viện ảnh: bấm ảnh nhỏ để đổi ảnh lớn, rê chuột để phóng to | |
| Bộ lọc | Thanh lọc bên trái cố định khi cuộn; lọc xong danh sách cập nhật mượt | |
| Huy hiệu tồn kho | Còn hàng (xanh), Sắp hết (hổ phách), Hết hàng (đỏ) | Luôn kèm chữ |
| Trang chủ (hero) | Nền navy với **họa tiết đường mạch điện** mờ, tương phản thấp, chỉ trang trí | Không che chữ |
| Chuyển trang | Mờ dần nhẹ | |

**Quy tắc kỹ thuật cho hiệu ứng:**
- Chỉ animate `transform` và `opacity` để mượt, tránh các thuộc tính gây tính lại bố cục.
- **Tôn trọng `prefers-reduced-motion`**: người dùng bật giảm chuyển động thì tắt hoặc giảm các hiệu ứng, trạng thái vẫn phải thể hiện bằng chữ.
- Hiệu ứng không được thay thế phản hồi bằng chữ cho trình đọc màn hình.

---

## 10. Lộ trình đề xuất

| Giai đoạn | Nội dung | Kết quả |
|---|---|---|
| **0. Nền tảng** | Chuyển cấu hình bí mật ra ngoài; sửa lỗi bảo mật (JWT secret, lộ dữ liệu user, log token); `@ControllerAdvice`; Flyway + schema MySQL; chuẩn hóa `BigDecimal` | Chạy ổn định trên MySQL |
| **1. Mua hàng cốt lõi (MVP)** | Thông số kỹ thuật + danh mục cây; phân trang/tìm/lọc; giỏ hàng đầy đủ; đặt hàng + trừ kho + vòng đời trạng thái; **COD và VietQR**; lịch sử đơn; hủy đơn; Admin quản lý sản phẩm, đơn, danh mục | Mua bán được bằng COD/chuyển khoản |
| **2. Thanh toán online & hoàn thiện** | **VNPay sandbox** (URL, return, IPN, hết hạn 15 phút); lọc theo thông số; đánh giá có kiểm tra đã mua; yêu thích; email thông báo; dashboard; cảnh báo tồn kho; nhiều địa chỉ; phí ship | Đủ chức năng nộp đồ án |
| **3. Mở rộng (nếu còn thời gian)** | Chế độ tối; giá theo bậc số lượng, MOQ; voucher; chat realtime; đăng nhập Google | Điểm cộng |

---

## 11. Giả định mặc định (không cần trả lời, chỉ sửa khi không hợp)

1. Phí vận chuyển: đồng giá cố định, miễn phí khi đơn đạt một mức nhất định (số cụ thể đặt trong cấu hình).
2. Không làm trả hàng/hoàn tiền tự động; nhân viên bán hàng xử lý tay khi cần.
3. Admin chỉ quản lý và quản trị; việc bán hàng do Sale, việc kỹ thuật do Kỹ thuật viên.
4. Đơn chuyển khoản quá 24 giờ chưa thanh toán thì tự hủy; đơn VNPay quá 15 phút.
5. Đồ án không có yêu cầu cụ thể từ môn học; chức năng bổ sung sẽ làm theo yêu cầu của bạn sau.

**Đặc tả chi tiết từng bước:** [PHASE1-1-product-catalog.md](PHASE1-1-product-catalog.md) (danh mục & sản phẩm linh kiện).

---

## 12. Quy ước viết code và quy trình làm việc

### 12.1 Quy ước viết code (mức fresher/junior)

Mục tiêu: người học Java cơ bản đọc là hiểu, có thể giải thích từng dòng khi bảo vệ đồ án.

**Nên dùng**
- Vòng lặp `for` / `for-each` và `if / else` rõ ràng thay cho chuỗi xử lý dài.
- Mỗi hàm làm **một việc**, ngắn (khoảng ≤ 30 dòng); chia nhỏ thành hàm phụ có tên dễ hiểu.
- Tên biến, tên hàm nói rõ ý nghĩa (ví dụ `findProductById`, `totalPrice`), không viết tắt khó hiểu.
- Kiểm tra dữ liệu **ở đầu hàm** (if sai thì ném lỗi ngay), phần xử lý chính viết sau.
- **Không viết comment trong code** (không `//`, không `/* */`, không `{/* */}`, không Javadoc). Code phải tự đọc hiểu nhờ tên biến, tên hàm rõ nghĩa và hàm ngắn một việc. Nếu một đoạn cần chú thích mới hiểu được thì tách thành hàm có tên mô tả đúng việc đó.
- Giữ nguyên kiểu code **đã có trong dự án**: `Controller → Service (interface + impl) → Repository`, `@Autowired` trên field, getter/setter viết tay, DTO và Mapper riêng, `AppException` + `ErrorCode` cho lỗi nghiệp vụ.
- Truy vấn: ưu tiên phương thức đặt tên của Spring Data (`findByNameContaining`) hoặc `@Query` ngắn. Riêng phần lọc động nhiều điều kiện thì dùng Specification nhưng viết **từng bước**: tạo danh sách điều kiện, có tham số nào thì `if` thêm điều kiện đó vào, tên hàm và tên biến mô tả từng bước.

**Không dùng**
- Chuỗi `stream()` dài hoặc lồng nhau, `Collectors.groupingBy`, `flatMap`, `reduce`.
- Chuỗi `Optional` (`map/flatMap/orElseGet...`) — dùng `if (x == null)` hoặc `orElseThrow` đơn giản.
- Lambda lồng nhau, method reference phức tạp, generics tự định nghĩa, reflection, annotation tự viết.
- Toán tử 3 ngôi lồng nhau, `switch` kiểu biểu thức, `record`, `var`, text block, `sealed`.
- Viết gộp nhiều việc trong một dòng cho "ngắn gọn".
- Thêm thư viện mới (như Lombok, MapStruct) nếu không thật sự cần.

**Ví dụ minh họa**
```java
// Không dùng: ngắn nhưng khó hiểu với người mới
return products.stream().filter(p -> p.isActive()).map(mapper::toDTO).toList();

// Nên dùng: dài hơn nhưng ai cũng đọc được
List<ProductDTO> result = new ArrayList<>();
for (Products product : products) {
    if (product.isActive()) {
        result.add(mapper.toDTO(product));
    }
}
return result;
```

### 12.2 Quy trình làm việc theo orchestrator

**Vai trò**
- **Orchestrator** (tôi, Claude): đọc đặc tả, **chia việc thành các nhiệm vụ nhỏ** độc lập, giao cho các worker (sub-agent), theo dõi, tích hợp và kiểm tra.
- **Worker**: nhận một nhiệm vụ, làm trên **nhánh riêng**, tự biên dịch và kiểm tra, tự commit, rồi báo lại cho orchestrator.

**Nhánh**
- Nhánh gốc để tích hợp: `develop` (thay cho nhánh cũ `feature/manh`, nhánh đó không dùng nữa). **Không** đụng tới `main`.
- Mỗi nhiệm vụ một nhánh con tách từ `develop`, đặt tên theo **chức năng**: `feature/<chức năng>`, ví dụ `feature/category`, `feature/cart`, `feature/order`, `feature/vnpay`, `feature/frontend`. Mỗi chức năng một nhánh, tên ngắn, viết thường, nối bằng dấu gạch ngang nếu cần.
- Mỗi worker làm trong **một worktree riêng** để không dẫm lên file của nhau.
- Chia việc sao cho các nhánh **sửa file khác nhau**. Việc phụ thuộc nhau (ví dụ entity trước, API sau) thì làm **tuần tự**; việc độc lập mới làm **song song**.

**Vòng làm việc của mỗi nhiệm vụ**
1. Orchestrator đảm bảo `develop` đã sạch (mọi thay đổi trước đó đã được commit), rồi tạo nhánh và giao việc.
2. Worker code, chạy `mvnw.cmd -q compile` (và test nếu có) cho đến khi **pass**.
3. Worker commit (có thể nhiều commit nhỏ), báo lại danh sách file đã đổi và kết quả kiểm tra.
4. Orchestrator **chờ** worker xong, xem lại thay đổi, rồi **merge vào `develop` ở local** theo đúng thứ tự phụ thuộc.
5. Sau mỗi lần merge, orchestrator chạy lại biên dịch và kiểm tra. Nếu hỏng: sửa tiếp hoặc hoàn tác merge đó, **không** để `develop` ở trạng thái không biên dịch được.
6. Merge xong thì xóa nhánh con ở local.

**Quy tắc an toàn**
- **Chỉ làm ở local**: không `git push`, không tạo PR, không đụng nhánh từ xa.
- Không dùng `--force`, `reset --hard`, `--no-verify`; không sửa hay xóa commit đã có.
- Chỉ `git add` **đúng các file thuộc nhiệm vụ**, không `git add .`. Các thay đổi không liên quan (ví dụ `.idea`, `mvnw` đang bị xóa) **để nguyên**, không đưa vào commit.
- **Không commit bí mật**: `application.properties` đã được `.gitignore`. Worktree không có file này, nên orchestrator sao chép vào worktree khi cần chạy thử và **không** commit nó.
- Xung đột merge không tự đoán: orchestrator đọc cả hai phía, giữ đúng ý của cả hai, rồi biên dịch lại.

### 12.3 Quy chuẩn commit

Theo kiểu **Conventional Commits** (khớp với lịch sử repo hiện có):

```
<type>(<phạm vi, có thể bỏ>): <mô tả ngắn>

<nội dung giải thích thêm, có thể bỏ>
```

- **type**: `feat` (thêm chức năng), `fix` (sửa lỗi), `refactor` (đổi cấu trúc, không đổi hành vi), `docs` (tài liệu), `test`, `chore` (cấu hình, dọn dẹp), `perf`.
- Dòng đầu: **tiếng Anh**, viết thường, thể mệnh lệnh ("add", "fix", không phải "added"), **≤ 72 ký tự**, không dấu chấm cuối. Không có khoảng trắng trước dấu hai chấm (khác vài commit cũ như `refactor : ...`).
- **Một commit = một thay đổi có ý nghĩa**, biên dịch được. Không gộp việc không liên quan vào một commit.
- **Tuyệt đối không có** dòng `Co-Authored-By`, không có dòng "Generated with ..." hay bất kỳ ghi chú nào về công cụ AI. Tác giả commit là tài khoản git của chủ dự án.
- Commit merge dùng mô tả mặc định rõ ràng: `merge feature/category into develop`.

Ví dụ:
```
feat(category): add parent and slug to category entity
feat(product): add paged product list with keyword and price filter
fix(auth): return 400 instead of 500 for invalid verify token
docs: add product catalog requirement
```

---

## 13. Nguồn tham khảo

**Chức năng & nghiệp vụ**
- [eCommerce Website Requirements: The Essential Checklist (Core dna)](https://www.coredna.com/blogs/eCommerce-website-requirements)
- [30 Major Requirements for Ecommerce Websites (Digital Suits)](https://digitalsuits.co/blog/10-major-requirements-for-e-commerce-website)
- [Starting a new ecommerce website: functionality and requirements (Ecommerce Partners)](https://ecommercepartners.com/2023/03/09/starting-a-new-ecommerce-website-functionality-and-requirements-to-consider/)
- [Order status and reservations (Adobe Commerce)](https://experienceleague.adobe.com/en/docs/commerce-admin/inventory/basics/order-status)
- [Order flow and status (VTEX)](https://help.vtex.com/docs/tutorials/order-flow-and-status)
- [How does reservation work (VTEX)](https://help.vtex.com/en/docs/tutorials/how-does-reservation-work)
- [Low-Level Design: E-commerce Order Management](https://techinterview.org/lld-ecommerce-order-management/)
- [Ecommerce order management best practices (Linnworks)](https://www.linnworks.com/blog/ecommerce-order-management-best-practices/)

**Linh kiện điện tử (lọc theo thông số)**
- [B2B electronic components & machinery launch (Baymard)](https://baymard.com/research-articles/b2b-electronic-components-machinery-launch)
- [Mouser Electronics' Filtering Options (Baymard)](https://baymard.com/ecommerce-design-examples/filtering-options/18333-mouser)
- [Build an ecommerce channel for industrial electronics (ElectroIQ)](https://electroiq.com/how-to-guide/build-an-ecommerce-channel-for-industrial-electronics/)

**Thanh toán**
- [Payments in Vietnam: An in-depth guide (Stripe)](https://stripe.com/en-pl/resources/more/payments-in-vietnam)
- [Vietnam payment methods (2C2P)](https://2c2p.com/blog/vietnam-payment-methods)
- [VNPay – best practices (thư viện vnpay.js)](https://vnpay.js.org/en/best-practices)
- [VNPay – verify IPN call (thư viện vnpay.js)](https://vnpay.js.org/en/ipn/verify-ipn-call)
- [VNPay – verify return URL (thư viện vnpay.js)](https://vnpay.js.org/en/verify-return-url)

**Màu sắc & hiệu ứng**
- [The Impact of Color on Conversion Rates (Adobe)](https://blog.adobe.com/en/publish/2017/03/29/the-impact-of-color-on-conversion-rates)
- [Color psychology (Shopify)](https://www.shopify.com/partners/blog/color-psychology)
- [Micro-interactions in eCommerce UX (Toptal)](https://www.toptal.com/designers/animation/ux-microinteractions-e-commerce-design)
- [Micro-Interactions in eCommerce (Inchoo)](https://inchoo.net/ux-ui-design/micro-interactions-in-ecommerce/)

> Ghi chú về độ tin cậy: nghiệp vụ tồn kho/trạng thái đơn lấy từ tài liệu của các nền tảng lớn, đã chỉnh cho quy mô một shop. Phần VNPay dựa trên thư viện Node cộng đồng và ví dụ Laravel, **không phải tài liệu chính thức cho Java**, cần đối chiếu tài liệu VNPay khi code. Các nguồn về màu sắc và hiệu ứng chủ yếu là blog thực hành; các con số về tỉ lệ chuyển đổi không được kiểm chứng. Không tìm được nguồn nêu bảng màu của các nhà phân phối linh kiện lớn.
