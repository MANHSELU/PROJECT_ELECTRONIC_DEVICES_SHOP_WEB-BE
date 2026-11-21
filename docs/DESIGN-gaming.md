# Thiết kế giao diện "Cyber-edge" (lấy cảm hứng từ ASUS ROG, đã đổi màu và hiệu ứng)

> Thay thế mục 9 của REQUIREMENTS.md (bảng màu cam/navy cũ). Shop bán **linh kiện PC**.
> Giữ từ ROG: nền đen, chữ hoa kiểu kỹ thuật, hình khối góc cạnh, ánh sáng neon, cảm giác "gaming".
> Khác ROG: **không dùng đỏ**; dùng cyan + tím. Không dùng gạch chéo lớn và glitch đỏ; thay bằng góc vát một phía, viền gradient xoay, đèn rọi theo con trỏ, lưới 3D chạy.

## 1. Bảng màu (chế độ tối là mặc định)

| Vai trò | Màu | Ghi chú |
|---|---|---|
| Nền trang | `#07080D` | gần đen, hơi xanh |
| Nền khối (card) | `#0F111A` | |
| Nền khối nổi | `#151826` | khi rê chuột, dropdown |
| Đường viền | `#232842` | |
| Chữ chính | `#E6E9F5` | tương phản > 14:1 trên nền trang |
| Chữ phụ | `#9AA3C0` | tương phản > 7:1 |
| **Màu nhấn chính** (nút hành động chính, liên kết, viền sáng) | cyan `#22D3EE`, hover `#67E8F9` | chữ trên nút dùng `#07080D` |
| **Màu nhấn phụ** (gradient, hào quang, nhãn nổi bật) | tím `#8B5CF6` | |
| Nhãn giảm giá / "HOT" | hồng `#F472B6` | |
| Thành công / còn hàng | `#34D399` | |
| Cảnh báo / sắp hết | `#FBBF24` | |
| Lỗi / hết hàng | `#F87171` | |

Gradient thương hiệu: `linear-gradient(135deg, #22D3EE, #8B5CF6)`.
Chế độ sáng vẫn có (nút chuyển trong Header): nền `#F4F6FB`, khối trắng, chữ `#0B1020`, cyan đậm hơn `#0891B2` cho chữ/viền để đạt tương phản; gradient giữ nguyên.
Quy tắc: **một nút hành động chính cyan trên mỗi màn hình**; không dùng màu làm tín hiệu duy nhất (luôn kèm chữ hoặc biểu tượng).

## 2. Chữ
- Tiêu đề, nút, menu: **Chakra Petch** (kiểu kỹ thuật, góc cạnh), viết hoa cho tiêu đề lớn, giãn chữ nhẹ (`tracking-wide`). Cài bằng `@fontsource/chakra-petch`.
- Nội dung: **Inter**. Giá, mã sản phẩm, thông số: **JetBrains Mono** (đã có).

## 3. Hình khối
- **Góc vát một phía:** card và nút có góc trên-phải vát 12–14 px (dùng `clip-path`), không bo tròn lớn.
- **Viền gradient 1 px** quanh card (cyan → tím), mờ khi bình thường, sáng khi rê chuột.
- Tiêu đề mục có **thanh dọc gradient** bên trái và một đường kẻ mảnh kéo dài.
- Thanh cuộn mảnh màu `#232842`, thumb cyan; màu bôi chọn chữ nền cyan chữ đen.

## 4. Hiệu ứng (không dùng thư viện hiệu ứng, chỉ CSS + React hooks nhỏ)

| # | Hiệu ứng | Chi tiết |
|---|---|---|
| 1 | **Lưới 3D chạy** ở hero | nền lưới phối cảnh (perspective grid) trôi chậm về phía người xem, mờ dần ở chân trời |
| 2 | **Vật thể 3D CSS** ở hero | khối "chip/GPU" làm bằng CSS 3D transform, xoay chậm, viền neon cyan/tím, đổ bóng phát sáng; nghiêng theo vị trí chuột |
| 3 | **Chữ tiêu đề hero** | hiện từng ký tự với hiệu ứng "scramble" (đổi ký tự ngẫu nhiên rồi chốt) một lần khi tải trang |
| 4 | **Viền gradient xoay** | khi rê chuột vào card sản phẩm, viền gradient chạy vòng quanh |
| 5 | **Đèn rọi theo con trỏ** | trên card, vùng sáng mờ (radial gradient) đi theo chuột bằng biến CSS `--mx`, `--my` |
| 6 | **Hiện dần khi cuộn** | các khối trượt lên 24 px + mờ → rõ, so le theo thứ tự (IntersectionObserver) |
| 7 | **Đếm số** | dải thống kê (sản phẩm, đơn đã giao, khách hàng...) đếm từ 0 khi vào màn hình |
| 8 | **Băng chạy thương hiệu** | dải chữ tên hãng (INTEL, AMD, NVIDIA, ASUS, MSI, GIGABYTE, CORSAIR, KINGSTON, SAMSUNG...) chạy ngang vô tận, dừng khi rê chuột |
| 9 | **Header** | dính trên cùng, nền mờ kính; gạch chân neon trượt ra khi rê vào menu; huy hiệu giỏ hàng nảy khi thêm hàng |
| 10 | **Nút** | quét ánh sáng chéo (shine) khi rê chuột, phát sáng nhẹ, nhấn xuống khi bấm |
| 11 | **Chi tiết sản phẩm** | ảnh nghiêng 3D nhẹ theo chuột, phóng to khi rê; bảng thông số sáng từng hàng khi rê |
| 12 | **Chuyển trang** | trang mới mờ + trượt nhẹ vào |
| 13 | **Skeleton** | khung tải có vệt sáng cyan chạy ngang |

Quy tắc kỹ thuật:
- Chủ yếu animate `transform` và `opacity`; phát sáng (`box-shadow`, `filter`) chỉ khi rê chuột hoặc trên ít phần tử.
- **`prefers-reduced-motion`**: tắt lưới chạy, xoay, scramble, băng chạy, đếm số (hiện giá trị cuối ngay), hiện dần; giữ đổi màu tức thì.
- Trên điện thoại (màn hình < 768 px): tắt đèn rọi và nghiêng 3D theo chuột, giảm độ phức tạp của hero.
- Mọi hiệu ứng phải giữ chữ **đọc được** (tương phản ≥ 4.5:1) trên nền động.
- Không thêm thư viện npm ngoài `@fontsource/*`.

## 5. Nội dung trang chủ (thứ tự)
1. **Hero**: nhãn nhỏ "LINH KIỆN PC CHÍNH HÃNG", tiêu đề lớn hiệu ứng scramble, mô tả một dòng, hai nút ("Mua sắm ngay" cyan, "Xây dựng cấu hình" viền), vật thể 3D bên phải, lưới 3D phía dưới.
2. **Dải thống kê** (đếm số) + **băng chạy thương hiệu**.
3. **Danh mục nổi bật**: lưới card lấy danh mục thật từ API, mỗi card có biểu tượng và hiệu ứng đèn rọi.
4. **Sản phẩm mới / Bán chạy**: tab chuyển, card sản phẩm có viền gradient xoay.
5. **Cam kết**: 4 ô (chính hãng, bảo hành, giao nhanh, hỗ trợ kỹ thuật).
6. **Dải kêu gọi** cuối trang và Footer tối.

## 6. Phạm vi đợt này
Chỉ giao diện (màu, chữ, hình khối, hiệu ứng, bố cục) và lời văn trên giao diện cho đúng "linh kiện PC". **Không** đổi dữ liệu sản phẩm, danh mục trong DB hay API.
