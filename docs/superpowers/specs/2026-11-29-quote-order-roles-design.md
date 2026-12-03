# Thiết kế: Báo giá, Lên đơn tại quầy, Đặt hàng nhà cung cấp, Lắp ráp và vai trò nhân viên

> Ngày: 2026-11-29 · Dự án: NeonRig (shop linh kiện PC, đồ án môn học) · Backend `backend/` (Spring Boot 3.5, Java 17, MySQL, test H2), frontend `frontend/` (React 18 + Vite + TS + Tailwind).
> Quy ước code và git: `docs/REQUIREMENTS.md` mục 12 (code mức junior, **không comment**, mỗi chức năng một nhánh `feature/<chức năng>` từ `develop`, commit chuẩn, không co-author).

## 1. Vì sao làm

Shop PC thật không bán theo kiểu "chỉ bán hàng có sẵn trong kho". Thực tế:
- Có **nhân viên sale** (tư vấn, báo giá, chốt đơn) và **thợ lắp máy** (lắp, cài, test).
- Khách hỏi món **chưa có trong kho** (hoặc **chưa từng có trên web**) thì sale nhắn Zalo cho **nhà cung cấp** hỏi còn hàng và giá nhập. Còn thì đặt, nhà cung cấp ship tới, shop **nhập về** rồi mới giao hoặc lắp cho khách.

Hệ thống hiện tại chỉ có đơn **khách tự đặt trên web**, bắt buộc đủ tồn kho, chỉ có 2 vai trò (ADMIN, MEMBER). Nên không phản ánh được quy trình trên.

**Thành công** = sale báo giá được mọi món (có sẵn, hết hàng, ngoài danh mục); lên đơn từ báo giá; món thiếu được theo dõi tới khi hàng về; máy cần lắp tự vào hàng chờ của thợ khi đủ hàng; mỗi vai trò chỉ thấy và làm đúng việc của mình.

## 2. Mục tiêu / Không làm / Không được xảy ra

**Mục tiêu**
1. **Báo giá** (tách biệt với đơn): lập, sửa, gửi link/in, lưu lịch sử; dòng có thể là hàng có sẵn, hàng hết, hoặc món gõ tay.
2. **Lên đơn tại quầy** bởi sale: tạo trực tiếp hoặc từ báo giá; khách có thể có tài khoản hoặc khách vãng lai.
3. **Đặt hàng nhà cung cấp**: món thiếu sinh "việc cần đặt", ghi nhà cung cấp, giá nhập, ngày hẹn, đã về; hàng về thì nhập kho và giữ cho đúng đơn.
4. **Lắp ráp**: đơn "cần lắp" và đủ hàng thì vào hàng chờ; thợ tự nhận, lắp, ghi chú, báo lỗi linh kiện.
5. **Vai trò**: thêm **SALE** và **TECHNICIAN** (thợ); admin tạo và đổi vai trò nhân viên.

**Không làm (đợt này)**
- Tích hợp Zalo API (sale vẫn tự nhắn Zalo, hệ thống chỉ **ghi lại**).
- Kế toán, công nợ nhà cung cấp, hóa đơn VAT, nhiều kho, bảo hành/đổi trả chi tiết.
- Khách tự gửi "yêu cầu báo giá" trên web (có thể làm sau).
- Xuất PDF bằng thư viện (dùng trang in của trình duyệt).

**Không được xảy ra (anti-goals)**
- Báo giá **không** giữ hàng, **không** trừ kho, **không** sinh việc đặt hàng.
- Đơn khách tự đặt trên web **không được hỏng**: luồng cũ (kho, voucher, giá theo bậc, VNPay, email, thông báo) vẫn chạy và 219 test hiện có vẫn pass.
- Thợ **không** thấy giá nhập, lợi nhuận, cài đặt, voucher; sale **không** sửa cài đặt, voucher, danh mục, khóa người dùng.
- Không bán vượt tồn kho; một đơn vị hàng không được giữ cho hai đơn.

## 3. Vai trò và quyền

| Chức năng | ADMIN | SALE | TECHNICIAN (thợ) | MEMBER (khách) |
|---|---|---|---|---|
| Dashboard doanh thu | ✅ | ❌ (chỉ số đơn cần xử lý) | ❌ | ❌ |
| Quản lý nhân viên: tạo tài khoản, đổi vai trò, khóa | ✅ | ❌ | ❌ | ❌ |
| Khóa/mở khách hàng | ✅ | ❌ | ❌ | ❌ |
| Cài đặt cửa hàng, mã giảm giá, danh mục | ✅ | ❌ (voucher: chỉ xem) | ❌ | ❌ |
| Sản phẩm: thêm, sửa giá, ẩn/hiện | ✅ | ❌ | ❌ | ❌ |
| Sản phẩm: xem, sửa tồn kho, mô tả, thông số, ảnh | ✅ | ✅ | ❌ | ❌ |
| Nhà cung cấp: xem, thêm, sửa | ✅ | ✅ | ❌ | ❌ |
| Trang "Tổng quan" | ✅ (xem, lọc theo nhân viên) | ✅ (số liệu của mình) | ❌ | ❌ |
| **Báo giá**: xem danh sách, chi tiết, in, sao chép link | ✅ | ✅ | ❌ | xem báo giá qua link |
| **Báo giá**: lập, sửa, gửi, hủy | ❌ | ✅ | ❌ | ❌ |
| **Lên đơn tại quầy** (trực tiếp hoặc từ báo giá), sửa đơn tại quầy | ❌ | ✅ | ❌ | ❌ |
| **Build PC**: lắp cấu hình, lưu cấu hình mẫu, sửa/xóa cấu hình mẫu và cấu hình của mình | ❌ | ✅ | ❌ | ❌ |
| Đơn hàng: xem tất cả, hủy | ✅ | ✅ | ❌ | chỉ đơn của mình |
| Đơn hàng: xác nhận, đổi trạng thái, ghi tiền cọc, thu tiền, hoàn tiền, xác nhận đã thu đủ, lập phiếu thu | ❌ | ✅ | ❌ | ❌ |
| Phiếu thu: xem | ✅ | ✅ | ❌ | ❌ |
| Phiếu thu: hủy | ✅ | ❌ | ❌ | ❌ |
| Chốt ca: xem | ✅ (mọi ca) | ✅ (ca của mình) | ❌ | ❌ |
| Chốt ca: mở ca, đóng ca | ❌ | ✅ | ❌ | ❌ |
| Khách hàng: xem hồ sơ | ✅ | ✅ | ❌ | ❌ |
| Khách hàng: thêm và đánh dấu ghi chú chăm sóc (của mình), lập báo giá/lên đơn từ hồ sơ | ❌ | ✅ | ❌ | ❌ |
| **Đặt hàng NCC**: ghi đã hỏi/đặt, giá nhập, ngày hẹn, đánh dấu đã về (nhập kho) | ✅ | ✅ | ❌ | ❌ |
| **Hàng chờ lắp ráp**: xem | ✅ | ✅ | ✅ | ❌ |
| **Hàng chờ lắp ráp**: nhận việc, bắt đầu, xong & test, ghi chú, báo lỗi linh kiện | ❌ | ❌ | ✅ | ❌ |
| Bảo hành: xem phiếu | ✅ | ✅ | ✅ | phiếu của đơn mình |
| Bảo hành: tiếp nhận phiếu mới | ❌ | ✅ | ❌ | ❌ |
| Bảo hành: đổi trạng thái | ❌ | ✅ | ✅ (kiểm tra, kết luận) | ❌ |
| Xem cấu hình đơn cần lắp (tên, số lượng, ghi chú; **không giá**) | ✅ | ✅ | ✅ | ❌ |
| Tin nhắn với khách | ✅ | ✅ | ❌ | ✅ (với shop) |
| Đánh giá: xem, xóa vi phạm | ✅ | ✅ | ❌ | viết đánh giá |
| Mua hàng trên web (giỏ, đặt hàng, VNPay...) | — | — | — | ✅ |

Ghi chú: ADMIN chỉ quản lý và quản trị, **không** làm việc bán hàng của SALE và không làm việc kỹ thuật của TECHNICIAN.

## 4. Cách làm (approaches)

- **A. Mở rộng bảng đơn hàng hiện có** cho cả đơn web lẫn đơn tại quầy (thêm nguồn đơn, khách vãng lai, dòng gõ tay, tiền cọc, cần lắp, trạng thái mới); báo giá, nhà cung cấp, việc đặt hàng, việc lắp là các bảng mới. *Ưu*: mọi đơn ở một chỗ, dùng lại email, thông báo, dashboard, lịch sử trạng thái, hủy-hoàn-kho. *Nhược*: phải sửa cẩn thận luồng đơn web.
- **B. Tạo bảng "đơn tại quầy" riêng**, tách hẳn đơn web. *Ưu*: không đụng luồng cũ. *Nhược*: nhân đôi logic (kho, trạng thái, email, dashboard, danh sách admin), admin phải xem hai nơi.
- **C. Chỉ ghi chú** (báo giá và đặt hàng làm ngoài, hệ thống chỉ lưu file/ghi chú). *Nhược*: không giải quyết bài toán.

**Đã chọn: A** (chủ dự án giao cách làm cho Claude; đây là lựa chọn của Claude). Lý do: một nơi xem mọi đơn, ít code trùng, khớp với cách shop vận hành.

## 5. Thiết kế chi tiết

### 5.1 Vai trò
- `Users.Role` thêm `SALE`, `TECHNICIAN` (giữ `GUEST`, `MEMBER`, `ADMIN`).
- Admin: `POST /api/admin/staff` (tạo tài khoản nhân viên: tên, email, mật khẩu, vai trò SALE/TECHNICIAN; `is_account_enabled = true`, không cần xác thực email); `PATCH /api/admin/users/{id}/role` (đổi vai trò; không tự hạ quyền chính mình; không đổi vai trò admin khác).
- Khu `/admin` của FE cho phép ADMIN, SALE, TECHNICIAN; thanh bên chỉ hiện mục được phép (bảng mục 3). Trang chủ admin theo vai trò: ADMIN → Dashboard; SALE → Đơn hàng; TECHNICIAN → Hàng chờ lắp ráp.
- Backend kiểm quyền bằng `@PreAuthorize` theo bảng mục 3 (giao diện ẩn mục chỉ là phụ).
- `/api/profile` và đổi mật khẩu cho mọi vai trò đã đăng nhập.

### 5.2 Nhà cung cấp
Entity `Supplier`: name, phone, zalo (chuỗi tự do), note, isActive, createdAt. API `GET/POST/PATCH /api/admin/suppliers` (ADMIN, SALE).

### 5.3 Báo giá
Entity `Quote`: quoteCode (`BG` + yyyyMMdd + `-` + số thứ tự), customer (Users, tùy chọn), customerName, customerPhone, customerNote, createdBy (Users), status (`DRAFT`, `SENT`, `ORDERED`, `EXPIRED`, `CANCELLED`), validUntil (mặc định +3 ngày), shareToken (chuỗi ngẫu nhiên khó đoán), note, subtotal, createdAt, updatedAt.
Entity `QuoteLine`: quote, lineType (`STOCK`: sản phẩm có trên web; `CUSTOM`: gõ tay), product (null nếu CUSTOM), name, spec (text), quantity, unitPrice, warrantyMonths (tùy chọn), note, sortOrder.
- Dòng `STOCK`: sale chọn sản phẩm, giá mặc định là giá áp dụng hiện tại (đã tính giá theo bậc), **sửa được**; hiển thị tồn kho hiện tại và nhãn "Có sẵn" hoặc "Cần đặt hàng" (chỉ để tham khảo, không giữ hàng).
- Dòng `CUSTOM`: sale nhập tên, thông số, giá báo.
- API (xem: ADMIN, SALE; lập, sửa, gửi, hủy: chỉ SALE): `GET /api/admin/quotes` (lọc status, từ khóa mã/tên/SĐT, phân trang), `GET/POST/PATCH /api/admin/quotes/{id}`, `POST /api/admin/quotes/{id}/send` (DRAFT → SENT), `POST /api/admin/quotes/{id}/cancel`.
- Công khai: `GET /api/quotes/view/{shareToken}` (không lộ người lập, giá nhập; báo giá hết hạn vẫn xem được nhưng hiện "Đã hết hạn").
- Hết hạn: báo giá `SENT` quá `validUntil` hiện là `EXPIRED` (cập nhật bằng job định kỳ có sẵn kiểu `OrderExpirationService`, hoặc tính khi đọc).
- FE: trang danh sách, trang lập/sửa (thêm dòng có sẵn bằng ô tìm sản phẩm theo tên/mã; thêm dòng gõ tay; tổng tiền tự tính), nút "Sao chép link", nút "In" (trang in sạch, khổ A4, có logo NeonRig, thông tin cửa hàng từ `config/shopInfo.ts`), nút **"Lên đơn"**. Trang công khai `/bao-gia/:token`.

### 5.4 Lên đơn tại quầy (mở rộng `Order`)
`Order` thêm: source (`WEB`, `STAFF`), createdBy (Users, null với đơn web), customer có thể null với khách vãng lai, customerName, customerPhone (đơn web lấy từ người nhận), needsAssembly (boolean), depositAmount (mặc định 0), quote (tham chiếu báo giá gốc, tùy chọn), assignedTechnician (Users, null), assemblyNote, assemblyStartedAt, assemblyFinishedAt.
`OrderDetail` thêm: lineType (`STOCK`, `CUSTOM`), name, spec (bản sao tại thời điểm đặt; product null với CUSTOM), fulfillment (`RESERVED` = đã giữ hàng trong kho, `TO_ORDER` = cần đặt NCC, `ARRIVED` = đã về và đã giữ cho đơn).
- `POST /api/admin/orders` (chỉ SALE): body gồm khách (userId hoặc tên + SĐT), dòng hàng (STOCK/CUSTOM với giá do sale nhập), phí ship, tiền cọc, cần lắp, phương thức thanh toán, địa chỉ giao (hoặc "khách nhận tại shop"), ghi chú. `POST /api/admin/quotes/{id}/order` tạo đơn từ báo giá (copy dòng, báo giá → `ORDERED`).
- Khi tạo đơn: với mỗi dòng STOCK, **giữ phần có sẵn** bằng cập nhật kho có điều kiện như luồng hiện tại; phần còn thiếu thì **tách thành dòng `TO_ORDER`** (ví dụ cần 3, kho còn 1: 1 dòng RESERVED số lượng 1 và 1 dòng TO_ORDER số lượng 2), sinh `ProcurementItem`. Dòng CUSTOM luôn `TO_ORDER`.
- Giá trên đơn tại quầy là giá sale nhập (không áp giá theo bậc tự động; voucher không dùng cho đơn tại quầy).
- Thanh toán: `paymentStatus` giữ nguyên; thêm hiển thị "đã cọc X, còn lại Y" từ `depositAmount`; "xác nhận đã thu đủ" chuyển `PAID` như hiện nay.

### 5.5 Đặt hàng nhà cung cấp
Entity `ProcurementItem`: orderDetail, order, product (null với CUSTOM), name, quantity, supplier (tùy chọn), purchasePrice (tùy chọn), status (`NEED_ORDER`, `ASKED`, `ORDERED`, `ARRIVED`, `CANCELLED`), expectedDate, note, updatedBy, updatedAt.
- API (ADMIN, SALE): `GET /api/admin/procurements` (lọc status, NCC; mặc định chưa về), `PATCH /api/admin/procurements/{id}` (đổi NCC, giá nhập, trạng thái, ngày hẹn, ghi chú), `POST /api/admin/procurements/{id}/arrive`.
- **Hàng về** (`arrive`): dòng STOCK: cộng tồn kho rồi trừ ngay cho đơn (trong cùng transaction), dòng chi tiết → `ARRIVED`; dòng CUSTOM: chỉ đổi `ARRIVED` (không có trong kho web). Khi **mọi** dòng của đơn đã RESERVED/ARRIVED, đơn tự chuyển trạng thái (mục 5.6).
- Hủy đơn: dòng RESERVED/ARRIVED loại STOCK hoàn kho như hiện nay; việc đặt chưa về → `CANCELLED`; hàng CUSTOM đã về do shop tự xử lý (ghi chú).

### 5.6 Trạng thái đơn (một luồng chung)
```
PENDING → [WAITING_STOCK] → [WAITING_ASSEMBLY → ASSEMBLING] → READY → SHIPPING → DELIVERED
   └─────────────── CANCELLED (từ mọi bước trước SHIPPING) ───────────────┘
```
- Bước trong ngoặc chỉ có khi cần: thiếu hàng → `WAITING_STOCK`; `needsAssembly` → qua lắp ráp.
- Đơn web hiện tại: `PENDING → READY → SHIPPING → DELIVERED`; trạng thái `CONFIRMED` cũ được đổi tên thành `READY` (dữ liệu cũ cần cập nhật, xem 5.9). `READY` nghĩa là "sẵn sàng giao / khách đến nhận".
- Khách nhận tại shop: `READY → DELIVERED` (bỏ SHIPPING).
- Chuyển trạng thái tự động: tạo đơn đủ hàng → bỏ qua `WAITING_STOCK`; hàng về đủ → `WAITING_ASSEMBLY` hoặc `READY`; thợ xong → `READY`. Sale chuyển tay theo các bước hợp lệ, admin chỉ được hủy đơn (cập nhật `OrderStatusRules` và test).
- Mọi lần đổi vẫn ghi `OrderStatusHistory`, vẫn gửi email/thông báo cho khách có tài khoản/email.

### 5.7 Lắp ráp (thợ)
- API: `GET /api/tech/jobs` (ADMIN, SALE, TECHNICIAN: đơn `WAITING_ASSEMBLY`, `ASSEMBLING`; trả cấu hình **không có giá**), `POST /api/tech/jobs/{orderId}/claim` (các thao tác từ đây chỉ TECHNICIAN; gán thợ đang đăng nhập; chỉ khi chưa ai nhận), `POST /api/tech/jobs/{orderId}/start` (→ `ASSEMBLING`), `POST /api/tech/jobs/{orderId}/finish` (ghi chú bắt buộc → `READY`), `POST /api/tech/jobs/{orderId}/report-issue` (ghi chú bắt buộc; đơn về `WAITING_STOCK`, sinh việc đặt hàng cho linh kiện lỗi nếu sale chọn sau).
- FE: trang "Hàng chờ lắp ráp" dạng thẻ theo cột (Chờ lắp / Đang lắp / Của tôi), xem cấu hình, nút theo trạng thái.

### 5.8 Màn hình mới (FE, khu `/admin`)
Báo giá (danh sách, lập/sửa, in), Lên đơn tại quầy, Đặt hàng NCC, Nhà cung cấp, Hàng chờ lắp ráp, Nhân viên (admin). Trang công khai `/bao-gia/:token`. Chi tiết đơn (admin và khách) hiển thị nguồn đơn, tiền cọc, tình trạng từng dòng (có sẵn / chờ hàng / đã về), thợ lắp và ghi chú lắp. Theo phong cách `docs/DESIGN-gaming.md`.

### 5.9 Ràng buộc kỹ thuật
- **Cột `status` của bảng `orders` trong MySQL đang là kiểu `enum(...)`** (Hibernate tạo). `ddl-auto=update` **không** sửa kiểu cột, nên thêm trạng thái mới sẽ lỗi khi lưu. Cần đổi cột sang `VARCHAR(30)` và đổi dữ liệu `CONFIRMED` → `READY` bằng một bước migrate chạy một lần khi khởi động (idempotent), tương tự với các cột enum mới nếu cần. Không dùng `ddl-auto=create`.
- Tránh `Sort.by` với tên thuộc tính có dấu `_` (đã gây lỗi trước đây); dùng `order by` JPQL hoặc Criteria.
- Test H2 phải tự đủ (không phụ thuộc `application.properties` thật).
- Không thêm thư viện mới.

## 6. Để lại cho người làm
- Tên lớp, cấu trúc package, cách chia commit.
- Thiết kế giao diện cụ thể trong khuôn khổ `DESIGN-gaming.md`.
- Cách sinh `shareToken` (đủ ngẫu nhiên, ví dụ UUID).
- Dữ liệu mẫu `dev`: thêm 1 tài khoản SALE (`sale@shop.local` / `Sale@123`) và 1 TECHNICIAN (`tech@shop.local` / `Tech@123`), 2 nhà cung cấp mẫu.

## 7. Quyết định bổ sung sau khi rà soát (lựa chọn của Claude, chủ dự án duyệt cùng tài liệu)

1. **Trạng thái ban đầu của đơn tại quầy**: tự tính khi tạo (sale đã chốt với khách nên không cần bước xác nhận): thiếu hàng → `WAITING_STOCK`; đủ hàng và cần lắp → `WAITING_ASSEMBLY`; đủ hàng, không lắp → `READY`. Ghi một dòng lịch sử `PENDING → <trạng thái>` với ghi chú "Tạo đơn tại quầy". Đơn web giữ bước `PENDING` chờ xác nhận như cũ.
2. **Thanh toán đơn tại quầy**: thêm phương thức `CASH` (tiền mặt tại quầy) bên cạnh COD, BANK_TRANSFER, VNPAY. Cột `payment_method` cũng migrate sang `VARCHAR` như cột `status`. Job tự hủy đơn quá hạn (`OrderExpirationService`) **chỉ áp dụng cho đơn `WEB`**.
3. **Thợ báo lỗi linh kiện** (`report-issue`): body gồm dòng hàng bị lỗi, số lượng, ghi chú. Phần hàng lỗi **không hoàn kho** (hàng hỏng); tự tạo **dòng `TO_ORDER` mới** thay thế và `ProcurementItem` tương ứng; đơn → `WAITING_STOCK`; thợ **vẫn được gán**. Khi hàng thay thế về đủ, đơn quay lại `WAITING_ASSEMBLY`.
4. **Nhà cung cấp không giao được**: sale đổi nhà cung cấp, giá nhập, ngày hẹn bất kỳ lúc nào trước khi `ARRIVED` (việc đặt quay về `NEED_ORDER`/`ASKED`/`ORDERED`). `CANCELLED` chỉ xảy ra khi **hủy đơn**. Không ai giao được thì sale hủy đơn.
5. **Sửa đơn tại quầy sau khi tạo**: chỉ sửa được tiền cọc, cần lắp ráp, ghi chú, thông tin giao hàng, phương thức thanh toán (`PATCH /api/admin/orders/{id}` với những trường này). **Không sửa dòng hàng/giá**: sai thì hủy đơn và lên đơn mới (tránh phải tính lại kho và việc đặt hàng).
6. **Khách không tự hủy đơn tại quầy** (chỉ sale/admin hủy). Khách vẫn tự hủy đơn web `PENDING` như hiện nay.
7. **Test hiện có**: được sửa các chỗ dùng `CONFIRMED` thành `READY`. Hành vi luồng web không đổi (chỉ đổi tên trạng thái). Toàn bộ test phải pass.
8. **Quy tắc báo giá**: `DRAFT` và `SENT` sửa được (giữ nguyên link, hiện "cập nhật lúc ..."); `EXPIRED` muốn dùng lại thì sửa `validUntil` → về `SENT`; chỉ `DRAFT`/`SENT` còn hạn mới lên đơn được; `ORDERED` và `CANCELLED` chỉ xem, không lên đơn lần hai.
9. **Lên đơn từ báo giá**: FE mở form "Lên đơn tại quầy" **điền sẵn** từ báo giá (khách, các dòng, giá); sale chỉnh rồi lưu. Backend dùng chung `POST /api/admin/orders` với `quoteId` tùy chọn (thay cho endpoint riêng `/quotes/{id}/order`); lưu xong báo giá → `ORDERED`.
10. **Dashboard**: doanh thu tính mọi đơn theo quy tắc hiện tại (đã `PAID`, hoặc COD/CASH đã giao); tiền cọc **không** tính là doanh thu cho tới khi thu đủ. SALE thấy trang "Việc cần làm" gồm số đơn web chờ xác nhận, đơn chờ hàng, việc đặt hàng chưa xử lý, đơn sẵn sàng giao; không thấy số tiền.
11. **Sửa sản phẩm của SALE**: dùng chung endpoint hiện có; service **từ chối (403)** nếu SALE gửi giá, giá theo bậc, `isActive`, danh mục, SKU. FE khóa các ô đó với SALE.
12. **Đổi vai trò**: admin đổi được giữa `MEMBER`, `SALE`, `TECHNICIAN` cho tài khoản không phải admin (kể cả nâng khách có sẵn thành nhân viên). **Không** cấp quyền `ADMIN` qua API (chỉ tài khoản admin có sẵn/dữ liệu mẫu). Không tự đổi vai trò của chính mình.

## 8. Nhập kho và lịch sử kho (bổ sung theo yêu cầu chủ dự án)

**Vì sao**: shop nhập hàng về để bán sẵn (không gắn với đơn nào), cần chứng từ và dấu vết; trước đây chỉ có "hàng đã về" theo đơn và sửa thẳng số tồn kho.

**Phiếu nhập kho** — entity `StockReceipt`: receiptCode (`PN` + yyyyMMdd + `-` + số thứ tự), supplier (tùy chọn), receivedDate, createdBy, note, status (`DRAFT`, `COMPLETED`, `CANCELLED`), totalCost, order (tùy chọn, khi phiếu sinh từ hàng đặt theo đơn), createdAt, completedAt. `StockReceiptLine`: receipt, product (null nếu là sản phẩm mới đang tạo), newProductName/newProductSku/newProductCategory/plannedSalePrice (chỉ cho dòng sản phẩm mới), quantity (>0), purchasePrice (>=0).
- `COMPLETED`: cộng tồn kho từng dòng trong một transaction; dòng sản phẩm mới tạo `Products` với `is_active = false` (chờ admin đặt giá và hiện lên web).
- Hủy phiếu `COMPLETED`: chỉ ADMIN, chỉ khi tồn kho hiện tại đủ để trừ lại; nếu không đủ → 400.
- API (ADMIN, SALE trừ khi ghi khác): `GET /api/admin/stock-receipts` (lọc trạng thái, NCC, ngày), `GET/POST/PATCH /api/admin/stock-receipts/{id}` (chỉ sửa khi `DRAFT`), `POST /api/admin/stock-receipts/{id}/complete`, `POST /api/admin/stock-receipts/{id}/cancel` (DRAFT: ADMIN/SALE; COMPLETED: chỉ ADMIN).
- Hàng đặt theo đơn về (mục 5.5 `arrive`): tự tạo một phiếu nhập `COMPLETED` gắn với đơn (dòng STOCK cộng kho rồi giữ cho đơn; dòng CUSTOM ghi phiếu nhưng không cộng kho web).

**Thẻ kho** — entity `StockMovement`: product, type (`RECEIPT`, `SALE`, `ORDER_CANCEL_RETURN`, `DEFECT`, `ADJUSTMENT`, `RECEIPT_CANCEL`), quantityChange (+/-), quantityAfter, reason, refType + refId (phiếu nhập / đơn hàng), createdBy (null nếu hệ thống), createdAt. **Mọi chỗ thay đổi `Products.quantity`** (tạo đơn web, tạo đơn tại quầy, hủy đơn, hàng về, thợ báo lỗi, phiếu nhập, điều chỉnh) đều ghi một dòng thẻ kho trong cùng transaction.
- `GET /api/admin/products/{id}/stock-movements` (ADMIN, SALE; phân trang, mới nhất trước).

**Điều chỉnh kho** thay cho sửa thẳng số tồn: `POST /api/admin/products/{id}/stock-adjust` body `{ quantityChange, reason }` (ADMIN, SALE; lý do bắt buộc; không cho tồn kho âm). Ô "tồn kho" trong form sửa sản phẩm chỉ còn hiển thị; tạo sản phẩm mới vẫn nhập tồn ban đầu (ghi thẻ kho `ADJUSTMENT` "tồn đầu kỳ").

**Quyền bổ sung** (thêm vào bảng mục 3): lập/hoàn tất phiếu nhập, điều chỉnh kho, xem thẻ kho, xem giá nhập: ADMIN, SALE. Hủy phiếu đã hoàn tất, duyệt giá và hiện sản phẩm mới tạo từ phiếu nhập: chỉ ADMIN. TECHNICIAN: không.

**Màn hình**: Phiếu nhập (danh sách, lập/sửa với ô tìm sản phẩm + dòng sản phẩm mới, nút Hoàn tất, bản in), tab "Lịch sử kho" trong trang sửa sản phẩm, hộp thoại "Điều chỉnh kho".
