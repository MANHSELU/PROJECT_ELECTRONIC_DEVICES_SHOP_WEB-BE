# Thiết kế: Kiểm tra dữ liệu và khép kín luồng báo giá → đơn hàng

## 1. Mục đích

Hiện nhiều form nhận dữ liệu sai rồi mới báo lỗi ở bước sau, hoặc không báo. Mục tiêu là web chặn được dữ liệu sai ngay tại chỗ nhập, backend chặn lại lần nữa, và luật "báo giá trước rồi mới lên đơn" đúng cả khi gọi thẳng API.

**Đạt khi:** nhập sai thì thấy lỗi tiếng Việt ngay dưới ô sai, dữ liệu đã gõ không mất, và gọi API với dữ liệu sai nhận mã 400 kèm lý do (không còn 500).

**Không làm:** đổi bố cục giao diện, thêm chức năng mới, sửa hay dọn dữ liệu cũ trong database.

**Coi là thất bại nếu:** dữ liệu cũ không mở hoặc không xem được nữa; luật ở giao diện và backend lệch nhau.

## 2. Những lỗ hổng đã tìm thấy

| # | Lỗ hổng |
|---|---|
| 1 | Chọn khách A từ gợi ý rồi gõ đè tên khách B, đơn vẫn gắn tài khoản A |
| 2 | Số điện thoại trong báo giá không được kiểm tra; lên đơn mới báo lỗi |
| 3 | Số lượng, đơn giá, bảo hành trong báo giá không có giới hạn trên; hàng ngoài danh mục để giá 0 được |
| 4 | Form lên đơn vẫn đổi số lượng, xóa, thêm món khác hẳn báo giá |
| 5 | Backend tạo đơn không cần báo giá và nhận giá bất kỳ |
| 6 | Chữ quá dài hoặc số quá lớn rơi vào lỗi "Internal server error" (theo đọc code) |
| 7 | Số điện thoại ở hồ sơ cá nhân, nhà cung cấp không được kiểm tra |
| 8 | Giá nhập, số lượng nhập kho, tiền mở ca, phí ship trong cài đặt không có giới hạn trên |

## 3. Cách làm

| Cách | Được | Mất |
|---|---|---|
| **A. Kiểm tra trong Service (Java) và hàm kiểm tra chung ở giao diện** (đề xuất) | Giống code đang có (`AppException`), luật có điều kiện viết dễ, dễ đọc | Phải viết hai nơi |
| B. Annotation `@NotBlank`, `@Size`, `@Valid` trên DTO | Ít code | Luật có điều kiện (khách vãng lai mới bắt buộc số điện thoại) không làm được gọn; phải đổi cách trả lỗi |
| C. Chỉ kiểm tra ở giao diện | Nhanh | Gọi API là vượt được; không sửa được lỗ hổng 5 và 6 |

Chọn **A** (đề xuất của người viết, chờ chủ dự án duyệt).

Backend có một lớp chung `Util/InputRules`. Giao diện có `utils/validation.ts` cùng các con số y hệt.

## 4. Luật chung

| Dữ liệu | Luật |
|---|---|
| Tên người | Bắt buộc, bỏ khoảng trắng hai đầu, 2–100 ký tự |
| Số điện thoại | 10 chữ số, bắt đầu bằng 0 (bỏ khoảng trắng trước khi kiểm tra) |
| Email | Đúng dạng `a@b.c`, tối đa 100 ký tự |
| Tên hàng, địa chỉ | Tối đa 255 ký tự; địa chỉ giao hàng tối thiểu 10 |
| Ghi chú | Tối đa 1000 ký tự và không vượt độ dài cột |
| Số lượng một dòng bán | Số nguyên 1–999 |
| Số lượng một dòng nhập kho | Số nguyên 1–10.000 |
| Số dòng một phiếu | 1–100 |
| Tiền | Số nguyên đồng, không âm, tối đa 1 tỷ một ô |
| Giá bán | Lớn hơn 0 |
| Tổng một phiếu | Tối đa 10 tỷ |
| Bảo hành | 0–120 tháng |

Luật mới chỉ áp dụng khi **lưu**. Xem dữ liệu cũ không bị ảnh hưởng. Khi sửa một bản ghi cũ có dữ liệu sai thì phải sửa ô sai mới lưu được.

## 5. Báo giá → đơn hàng

### 5.1 Báo giá
- Tên khách và **số điện thoại đều bắt buộc** (vì lên đơn cần).
- Hạn báo giá: sau hiện tại, tối đa 90 ngày.
- Hàng trong danh mục: backend **tự lấy giá** (có giá bậc) và bảo hành từ sản phẩm, bỏ qua giá gửi lên. Riêng khi lưu lại báo giá mà dòng đó không đổi sản phẩm và số lượng thì giữ giá đã báo.
- Hàng trong danh mục đang bị ẩn thì không thêm được.
- Một sản phẩm chỉ một dòng.
- Hàng ngoài danh mục: tên và giá lớn hơn 0 là bắt buộc.
- Gõ sửa tên hoặc số điện thoại sau khi chọn khách có tài khoản thì **tự gỡ liên kết tài khoản**. Backend cho phép gỡ trên báo giá đã lưu.

### 5.2 Lên đơn
Khách đã đồng ý báo giá nên lúc lên đơn **không đổi hàng, số lượng, giá**. Muốn đổi thì quay lại sửa báo giá.
- Backend bắt buộc có báo giá, tự lấy khách và các dòng hàng từ báo giá; dữ liệu dòng hàng gửi kèm bị bỏ qua.
- Form lên đơn hiện hàng ở dạng chỉ xem, chỉ cho chọn thanh toán, cọc, giao nhận, lắp ráp, ghi chú.
- Báo giá còn thay đổi chưa lưu, đã hết hạn, đã hủy hoặc đã lên đơn thì không lên đơn được.
- Cọc không lớn hơn tổng đơn.
- Khách nhận tại cửa hàng: phí ship bằng 0, không dùng được COD.
- Giao tận nơi: bắt buộc địa chỉ, không dùng được "tiền mặt tại cửa hàng". Phí ship tối đa 10 triệu.

## 6. Các form khác

| Form | Bổ sung (cái đã có thì giữ) |
|---|---|
| Sản phẩm | Giá tối đa 1 tỷ, tồn kho tối đa 100.000, giới hạn độ dài các ô chữ |
| Nhập kho | Giới hạn số lượng, giá nhập, giá bán dự kiến, số dòng |
| Nhà cung cấp | Số điện thoại đúng dạng nếu có nhập; độ dài tên, địa chỉ, ghi chú |
| Đặt hàng nhà cung cấp | Giá nhập tối đa 1 tỷ; độ dài ghi chú |
| Mã giảm giá | Số tiền giảm, đơn tối thiểu tối đa 1 tỷ; lượt dùng tối đa 100.000 |
| Thu chi, ca | Tiền mở ca tối đa 1 tỷ; tiền đếm và một phiếu thu tối đa 10 tỷ (vì một ca hoặc một đơn có thể hơn 1 tỷ); độ dài ghi chú, lý do |
| Bảo hành | Độ dài tên, mô tả lỗi, ghi chú |
| Tài khoản, đăng ký, hồ sơ | Tên 2–100; số điện thoại đúng dạng nếu có nhập; email tối đa 100 |
| Cài đặt | Phí ship tối đa 10 triệu; ngưỡng miễn phí tối đa 1 tỷ; ngưỡng sắp hết 0–1000; số tài khoản chỉ gồm chữ số |
| Đặt hàng web | Tên người nhận, địa chỉ theo luật chung |

## 7. Cách báo lỗi
- Lỗi hiện ngay dưới ô sai, kiểm tra khi rời ô và khi bấm lưu.
- Còn lỗi thì không gửi; giữ nguyên dữ liệu đã gõ.
- Nút lưu bị khóa trong lúc đang gửi.
- Backend trả `{ code, message }` tiếng Việt. Lỗi ràng buộc database trả 400 thay vì 500.

## 8. Kiểm thử
- Mỗi luật ở backend có test: một giá trị hợp lệ ở biên và một giá trị sai.
- Test cũ đang lên đơn không có báo giá được sửa để tạo báo giá trước.
- Giao diện: build thành công, kèm danh sách thao tác nhập sai để chủ dự án tự thử.

## 9. Thứ tự làm
Mỗi đợt một nhánh `feature/...`, test xong mới gộp vào `develop`.
1. Báo giá và lên đơn (mục 5, lỗ hổng 1–6) cùng hàm kiểm tra chung.
2. Sản phẩm, nhập kho, nhà cung cấp, đặt hàng, mã giảm giá.
3. Thu chi, bảo hành, tài khoản, hồ sơ, cài đặt, đặt hàng web.

## 10. Người làm tự quyết
Tên hàm, cách chia file kiểm tra, câu chữ báo lỗi, mã lỗi mới (từ 31000).
