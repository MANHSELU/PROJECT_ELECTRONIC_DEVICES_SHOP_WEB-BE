# Thiết kế: Nhắn tin nội bộ và nhóm

## Mục đích
Nhân viên (admin, sale, kỹ thuật) nhắn cho nhau ngay trong web, không phải qua Zalo: hỏi hàng, báo lắp xong, trao đổi về đơn. Khách không thấy phần này.

**Đạt khi:** nhân viên mở được chat 1-1 với đồng nghiệp, tạo được nhóm, tin mới hiện sau tối đa vài giây, có số tin chưa đọc.

**Không làm:** gửi ảnh hoặc file, thu hồi hay sửa tin, tin nhắn thời gian thực (WebSocket), đổi tên nhóm, xóa nhóm. Tin nhắn khách ↔ shop giữ nguyên.

**Coi là thất bại nếu:** khách đọc được tin nội bộ, hoặc người ngoài nhóm đọc được tin của nhóm.

## Cách làm
| Cách | Được | Mất |
|---|---|---|
| **1. Bảng mới cho chat nội bộ, giao diện tự tải lại vài giây một lần** (chọn) | Không đụng chat khách đang chạy, dễ hiểu | Tin đến trễ vài giây |
| 2. Dùng chung bảng tin nhắn khách | Ít bảng | Dễ làm hỏng chat khách, nguy cơ lộ tin |
| 3. WebSocket | Tức thì | Phức tạp, khó giải thích |

## Luật
- Chỉ admin, sale, kỹ thuật đang hoạt động được chat và được thêm vào nhóm.
- Chat 1-1: mở lại thì dùng đúng phòng cũ (mỗi cặp một phòng).
- Nhóm: tên 2–100 ký tự, ít nhất 1 thành viên khác người tạo, tối đa 50 người. Nhân viên nào cũng tạo được.
- Người tạo thêm hoặc bớt thành viên; thành viên khác tự rời được; người tạo không rời được.
- Tin nhắn 1–1000 ký tự. Chỉ thành viên đọc và gửi được.
- Chưa đọc = tin của người khác có số thứ tự lớn hơn mốc đã đọc của mình. Mở phòng là đọc hết.
- Mã lỗi mới từ 32000.

## Giao diện
Trang Tin nhắn có hai tab: **Khách hàng** (như cũ; kỹ thuật không thấy) và **Nội bộ**. Tab Nội bộ có danh sách phòng, nút **+ Chat mới** (chọn đồng nghiệp) và **+ Tạo nhóm**, khung chat giống chat khách nhưng tin của người khác có hiện tên. Số tin chưa đọc trên menu gồm cả hai loại.
