package Util;

import Model.Voucher;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

// Tính giảm giá và kiểm tra điều kiện mã (không cần Spring hay database)
public class VoucherCalculator {

    // Trả về lý do mã không dùng được (tiếng Việt), hợp lệ thì trả về null
    public static String checkError(Voucher voucher, BigDecimal subtotal, LocalDateTime now) {
        if (voucher == null || !voucher.isActive()) {
            return "Mã giảm giá không tồn tại";
        }
        if (voucher.getStartAt() != null && now.isBefore(voucher.getStartAt())) {
            return "Mã giảm giá chưa đến thời gian sử dụng";
        }
        if (voucher.getEndAt() != null && now.isAfter(voucher.getEndAt())) {
            return "Mã giảm giá đã hết hạn";
        }
        if (voucher.getUsageLimit() != null && voucher.getUsedCount() >= voucher.getUsageLimit()) {
            return "Mã giảm giá đã hết lượt sử dụng";
        }
        if (subtotal.compareTo(voucher.getMinOrderAmount()) < 0) {
            return "Đơn hàng chưa đạt giá trị tối thiểu " + voucher.getMinOrderAmount().toBigInteger() + "đ để dùng mã";
        }
        return null;
    }

    // Số tiền giảm: PERCENT làm tròn xuống và không quá maxDiscount, FIXED lấy value; không vượt tiền hàng
    public static BigDecimal calculateDiscount(Voucher voucher, BigDecimal subtotal) {
        if (subtotal.compareTo(voucher.getMinOrderAmount()) < 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal discount = voucher.getValue();
        if (voucher.getType() == Voucher.Type.PERCENT) {
            discount = subtotal.multiply(voucher.getValue()).divide(BigDecimal.valueOf(100), 0, RoundingMode.DOWN);
            if (voucher.getMaxDiscount() != null && discount.compareTo(voucher.getMaxDiscount()) > 0) {
                discount = voucher.getMaxDiscount();
            }
        }
        if (discount.compareTo(subtotal) > 0) {
            discount = subtotal;
        }
        return discount;
    }
}
