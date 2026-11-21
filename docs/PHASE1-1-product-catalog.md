# Giai đoạn 1 – Bước 1: Danh mục & sản phẩm linh kiện

> Thuộc [REQUIREMENTS.md](REQUIREMENTS.md) (các mục PRD-01…PRD-13, CAT-01/02, PRD-10, ADM-01…04). Ngày: 2026-11-21.
> Mục tiêu: có đủ dữ liệu và API để FE hiển thị **trang danh sách, bộ lọc, trang chi tiết** của một shop linh kiện điện tử. Giỏ hàng và đặt hàng làm ở bước sau.

## 1. Phạm vi

**Làm trong bước này**
1. Mô hình dữ liệu: danh mục dạng cây, thông tin linh kiện, thông số kỹ thuật.
2. API công khai: danh sách (phân trang, tìm, lọc, sắp xếp), chi tiết, cây danh mục, dữ liệu cho bộ lọc, sản phẩm nổi bật.
3. API quản trị: thêm/sửa/ẩn sản phẩm (kèm thông số), thêm/sửa/xóa danh mục.
4. Dữ liệu mẫu để demo.
5. Gỡ các API cũ trả thẳng entity.

**Không làm**: giỏ hàng, đặt hàng, thanh toán, đánh giá, yêu thích, giá theo bậc, MOQ (chỉ lưu cột, chưa áp dụng).

## 2. Quyết định mặc định (sửa nếu không hợp)

| # | Nội dung | Mặc định |
|---|---|---|
| a | Hãng sản xuất | Lưu dạng **chuỗi** trong sản phẩm, chưa làm bảng riêng |
| b | Số ảnh khi tạo sản phẩm | **1–8 ảnh**, mỗi ảnh ≤ 5 MB, chỉ `jpg/png/webp`. (Bỏ quy tắc cũ "≥ 4 ảnh" vì linh kiện thường ít ảnh) |
| c | Xóa sản phẩm | **Ẩn** (`is_active=false`), không xóa cứng |
| d | Ngưỡng "sắp hết hàng" | `quantity ≤ 10`, cấu hình bằng `shop.low-stock-threshold` |
| e | Kích thước trang | Mặc định 12, tối đa 48 |
| f | API cũ (`getAllProduct`, `getDetailProduct`, `findByCategory`, `searchProduct`, `filterProductBy*`) | **Gỡ bỏ**, thay bằng API mới. Chưa có FE dùng chúng. `topProducts` đổi thành `/api/products/top` |
| g | Tiền | VND, số nguyên về mặt hiển thị (`DECIMAL(15,2)` ở DB) |
| h | Collation DB | `utf8mb4_unicode_ci` để tìm không phân biệt hoa thường và dấu |

## 3. Mô hình dữ liệu

### 3.1 `Category` (sửa)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| `category_id` | int, PK | có sẵn |
| `category_name` | varchar(100), not null | có sẵn |
| `parent_id` | int, FK → `category`, null | **mới**; null = danh mục gốc |
| `slug` | varchar(120), unique, not null | **mới**; ví dụ `dien-tro` |
| `sort_order` | int, mặc định 0 | **mới** |

Quy tắc: không tạo vòng (A cha của B, B cha của A); tối đa **3 cấp**.

### 3.2 `Products` (sửa)
Giữ: `product_id`, `category_id`, `product_name`, `quantity`, `description`, `product_price`.

| Cột mới | Kiểu | Ghi chú |
|---|---|---|
| `sku` | varchar(64), **unique**, not null | ví dụ `RES-0603-10K` |
| `part_number` | varchar(100), index | mã nhà sản xuất, ví dụ `ESP32-WROOM-32E` |
| `manufacturer` | varchar(100), index | ví dụ `Espressif` |
| `package_type` | varchar(50), null | ví dụ `SMD 0603`, `DIP-8` |
| `datasheet_url` | varchar(500), null | phải bắt đầu bằng `http://` hoặc `https://` |
| `min_order_qty` | int, mặc định 1 | chỉ lưu, chưa áp dụng |
| `is_active` | boolean, mặc định true | ẩn khi false |
| `sold_count` | int, mặc định 0 | dùng cho sắp xếp "bán chạy", cập nhật ở bước đặt hàng |
| `created_at` | datetime | tự điền khi tạo |

Giá trị suy ra (không lưu): `stock_status` = `OUT_OF_STOCK` nếu `quantity = 0`; `LOW_STOCK` nếu `quantity ≤ ngưỡng`; còn lại `IN_STOCK`.

### 3.3 `ProductAttribute` (mới)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| `id` | int, PK | |
| `product_id` | int, FK | `ON DELETE CASCADE` |
| `attr_name` | varchar(80) | ví dụ `Điện áp`, `Công suất`, `Điện trở` |
| `attr_value` | varchar(120) | ví dụ `3.3V`, `0.1W`, `10kΩ` |
| `unit` | varchar(20), null | để trống nếu giá trị đã kèm đơn vị |
| `sort_order` | int | thứ tự hiển thị |

Ràng buộc: duy nhất `(product_id, attr_name)`; index `(attr_name, attr_value)` để lọc.

### 3.4 Giữ nguyên
`Images` (quan hệ nhiều ảnh – một sản phẩm, lưu `public_image_url` để xóa trên Cloudinary). Ảnh đầu tiên theo thứ tự id là **ảnh đại diện** (thumbnail).

## 4. API công khai

Mọi phản hồi lỗi có dạng `{ "message": "..." }` (hoặc kèm `code`). Không trả entity JPA, chỉ trả DTO.

### 4.1 `GET /api/categories` – cây danh mục
```json
[
  { "id": 1, "name": "Linh kiện thụ động", "slug": "linh-kien-thu-dong",
    "children": [ { "id": 2, "name": "Điện trở", "slug": "dien-tro", "children": [] } ] }
]
```
Sắp xếp theo `sort_order`, rồi theo tên.

### 4.2 `GET /api/products` – danh sách

| Tham số | Ý nghĩa |
|---|---|
| `keyword` | tìm trong tên, `part_number`, `sku`, `manufacturer`; không phân biệt hoa thường và dấu |
| `categoryId` | lấy **cả danh mục con** |
| `manufacturer` | có thể lặp lại nhiều lần (điều kiện **HOẶC** giữa các hãng) |
| `minPrice`, `maxPrice` | khoảng giá, bao gồm hai đầu |
| `inStock` | `true` = chỉ còn hàng |
| `attr.<tên>` | lọc theo thông số, ví dụ `attr.Điện áp=3.3V`; lặp lại cùng tên = **HOẶC**; khác tên = **VÀ** |
| `sort` | `newest` (mặc định), `price_asc`, `price_desc`, `name_asc`, `name_desc`, `best_selling` |
| `page` (từ 0), `size` | phân trang |

Chỉ trả sản phẩm `is_active = true`. Giá trị `sort` hoặc `size` không hợp lệ → 400.

Phản hồi:
```json
{
  "content": [
    { "id": 12, "sku": "ESP32-DEVKIT", "name": "Kit ESP32 DevKit V1",
      "partNumber": "ESP32-WROOM-32E", "manufacturer": "Espressif",
      "price": 135000, "stockStatus": "IN_STOCK", "thumbnail": "https://…",
      "category": { "id": 7, "name": "Vi điều khiển" } }
  ],
  "page": 0, "size": 12, "totalElements": 37, "totalPages": 4
}
```

### 4.3 `GET /api/products/{id}` – chi tiết
Trả đầy đủ: `id, sku, name, partNumber, manufacturer, packageType, datasheetUrl, description, price, quantity, stockStatus, minOrderQty, images[] (id, url), attributes[] (name, value, unit), category, breadcrumb[] (từ gốc đến danh mục của sản phẩm)`.
Sản phẩm không tồn tại hoặc đã ẩn → **404**.

### 4.4 `GET /api/products/top`
Tối đa 8 sản phẩm: sắp theo `sold_count` giảm dần, rồi `created_at` giảm dần; chỉ `is_active`.

### 4.5 `GET /api/categories/{id}/filters` – dữ liệu cho bộ lọc
Tính trên các sản phẩm đang hoạt động trong danh mục đó **và danh mục con**:
```json
{
  "manufacturers": [ { "value": "Espressif", "count": 5 } ],
  "priceRange": { "min": 1000, "max": 450000 },
  "attributes": [
    { "name": "Điện áp", "values": [ { "value": "3.3V", "count": 8 }, { "value": "5V", "count": 4 } ] }
  ]
}
```
Chỉ liệt kê thông số có **ít nhất 2 giá trị khác nhau** (thông số chỉ có một giá trị thì lọc vô nghĩa). Danh mục không tồn tại → 404.

## 5. API quản trị (vai trò `ADMIN`)

| Method + đường dẫn | Việc |
|---|---|
| `GET /api/admin/products` | danh sách như 4.2 nhưng **gồm cả sản phẩm ẩn**, có thêm `isActive`, `quantity` |
| `POST /api/admin/products` | tạo; `multipart/form-data` gồm phần `data` (JSON) và `images` (1–8 file) |
| `PATCH /api/admin/products/{id}` | sửa; `data` (JSON, trường nào gửi mới sửa), `images` tùy chọn |
| `DELETE /api/admin/products/{id}` | ẩn sản phẩm |
| `POST /api/admin/categories` | tạo danh mục (`name`, `parentId` tùy chọn); `slug` tự sinh từ tên, bỏ dấu |
| `PATCH /api/admin/categories/{id}` | đổi tên, đổi cha, đổi thứ tự |
| `DELETE /api/admin/categories/{id}` | xóa; **chặn (400)** nếu còn danh mục con hoặc còn sản phẩm |

Phần `data` của sản phẩm:
```json
{ "name": "…", "sku": "…", "partNumber": "…", "manufacturer": "…", "packageType": "…",
  "datasheetUrl": "https://…", "description": "…", "price": 135000, "quantity": 50,
  "categoryId": 7, "minOrderQty": 1,
  "attributes": [ { "name": "Điện áp", "value": "3.3V", "unit": null } ] }
```

Khi sửa:
- Gửi `attributes` thì **thay toàn bộ** thông số bằng danh sách mới; không gửi thì giữ nguyên.
- Có gửi `images` thì thêm ảnh mới; **xóa ảnh cũ** làm bằng yêu cầu riêng `DELETE /api/admin/products/{id}/images/{imageId}` (không được xóa ảnh cuối cùng).
- Tạo ảnh thất bại thì **cả thao tác hủy** (không để sản phẩm mất ảnh một nửa).

**Kiểm tra dữ liệu (trả 400 kèm thông báo rõ):** `name` bắt buộc ≤ 255; `sku` bắt buộc, duy nhất (trùng → 409); `price` > 0; `quantity` ≥ 0; `categoryId` tồn tại; `datasheetUrl` đúng định dạng; tên thông số không trùng trong cùng một sản phẩm; ảnh đúng loại và dung lượng.

## 6. Dữ liệu mẫu (cho demo)

Tự nạp khi chạy với profile `dev`, **chỉ khi bảng danh mục còn trống**.
- **Danh mục gốc (6):** Vi điều khiển & kit phát triển · Cảm biến · Linh kiện thụ động (Điện trở, Tụ điện) · Linh kiện bán dẫn (Diode, Transistor, IC) · Module & giao tiếp · Dụng cụ & phụ kiện.
- **Khoảng 24 sản phẩm** với đủ thông số thật (ví dụ ESP32, Arduino Nano, điện trở 10kΩ 0603, tụ 100nF, cảm biến DHT22, LM7805, 2N2222, module HC-05, mỏ hàn…), có hãng, kiểu đóng gói, datasheet, tồn kho khác nhau (gồm vài sản phẩm hết hàng và sắp hết).
- Ảnh dùng URL ảnh minh họa công khai/placeholder, không cần tải lên Cloudinary.

## 7. Yêu cầu phi chức năng của bước này

- **Hiệu năng:** danh sách và bộ lọc không bị N+1; ảnh đại diện lấy kèm trong truy vấn (hoặc batch). Có index theo mục 3. Với ~10.000 sản phẩm, trang danh sách phản hồi < 500 ms.
- **Truy vấn lọc:** dùng JPA Specification nhưng viết **từng bước theo mục 12.1** (tạo danh sách điều kiện, có tham số nào thì `if` thêm vào, tên hàm và tên biến rõ nghĩa, không dùng comment), không dùng stream/lambda lồng. Lọc thông số dùng `EXISTS` để không nhân bản dòng.
- **Bảo mật:** các API công khai chỉ đọc, không trả trường nội bộ; API quản trị kiểm tra vai trò ở backend; kiểm tra loại và dung lượng file upload.
- **Cấu trúc code:** theo mô hình đang dùng `Controller → Service (interface + impl) → Repository`, có DTO và Mapper. **Cú pháp mức fresher/junior** theo mục 12.1 của REQUIREMENTS.md.
- **Kiểm thử:** test tự động cho: tìm theo từ khóa, lọc kết hợp (VÀ/HOẶC), phân trang và sắp xếp, `stock_status`, cây danh mục (chặn vòng, chặn xóa), trùng `sku`, ẩn sản phẩm.

## 8. Tiêu chí nghiệm thu

1. `GET /api/categories` trả cây đúng thứ tự; danh mục con xuất hiện trong `children`.
2. `GET /api/products?categoryId=<cha>` trả cả sản phẩm của danh mục con.
3. `keyword=esp32`, `keyword=ESP32`, `keyword=10k` đều tìm được đúng sản phẩm; `keyword=dien tro` tìm được "Điện trở".
4. `attr.Điện áp=3.3V&attr.Điện áp=5V&manufacturer=Espressif` trả đúng giao của các điều kiện theo quy tắc HOẶC/VÀ ở mục 4.2.
5. `sort=price_asc` và `price_desc` đúng thứ tự; `size=100` → 400.
6. Sản phẩm `quantity=0` có `stockStatus=OUT_OF_STOCK`; `inStock=true` loại nó ra.
7. Sản phẩm đã ẩn không xuất hiện ở API công khai, `GET /api/products/{id}` trả 404, nhưng vẫn thấy ở API admin.
8. `GET /api/categories/{id}/filters` trả số lượng đúng và bỏ thông số chỉ có một giá trị.
9. Admin tạo sản phẩm kèm thông số thành công; tạo trùng `sku` → 409; không phải admin → 403, chưa đăng nhập → 401.
10. Xóa danh mục còn sản phẩm hoặc còn danh mục con → 400, dữ liệu không đổi.
11. Không có endpoint nào trong số này trả mật khẩu, token hay trường nội bộ.
12. Các API cũ ở mục 2(f) không còn tồn tại.

## 9. Thứ tự thực hiện

Làm theo quy trình orchestrator ở mục 12.2 và quy chuẩn commit ở mục 12.3 của [REQUIREMENTS.md](REQUIREMENTS.md): mỗi chức năng một nhánh `feature/<chức năng>` (ví dụ `feature/catalog`, `feature/product-list`), tự commit, tự merge vào `develop` ở local. Bước 1 làm trước; các bước 2 và 3 sửa file khác nhau nên có thể song song sau bước 1.

1. Sửa entity `Category`, `Products`, thêm `ProductAttribute` (+ index).
2. Cây danh mục: repository, service, `GET /api/categories`, API admin danh mục.
3. Danh sách sản phẩm: Specification, phân trang, tìm, lọc, sắp xếp.
4. Chi tiết sản phẩm và `top`.
5. API bộ lọc theo danh mục.
6. API admin sản phẩm (tạo, sửa, ẩn, xóa ảnh).
7. Dữ liệu mẫu `dev`.
8. Gỡ API cũ, rà soát bảo mật, chạy toàn bộ tiêu chí nghiệm thu.
