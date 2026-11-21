package Util;

import Model.PriceTier;

import java.math.BigDecimal;
import java.util.List;

// Tính giá áp dụng theo số lượng mua (không cần Spring hay database)
public class PriceCalculator {

    // Lấy giá của bậc có minQty lớn nhất mà minQty <= quantity, không có bậc nào thì dùng giá gốc
    public static BigDecimal getUnitPrice(BigDecimal basePrice, int quantity, List<PriceTier> tiers) {
        if (tiers == null) {
            return basePrice;
        }
        BigDecimal result = basePrice;
        int bestMinQty = 0;
        for (PriceTier tier : tiers) {
            if (tier.getMinQty() <= quantity && tier.getMinQty() > bestMinQty) {
                bestMinQty = tier.getMinQty();
                result = tier.getUnitPrice();
            }
        }
        return result;
    }

    // Thành tiền của một dòng = giá áp dụng * số lượng
    public static BigDecimal getLineTotal(BigDecimal basePrice, int quantity, List<PriceTier> tiers) {
        BigDecimal unitPrice = getUnitPrice(basePrice, quantity, tiers);
        return unitPrice.multiply(BigDecimal.valueOf(quantity));
    }
}
