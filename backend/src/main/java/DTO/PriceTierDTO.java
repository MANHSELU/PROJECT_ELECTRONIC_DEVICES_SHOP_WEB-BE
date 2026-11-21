package DTO;

import java.math.BigDecimal;

// Một bậc giá: mua từ minQty cái thì giá mỗi cái là unitPrice
public class PriceTierDTO {
    private int minQty;
    private BigDecimal unitPrice;

    // Constructor rỗng để Spring đọc được JSON gửi lên
    public PriceTierDTO() {
    }

    public PriceTierDTO(int minQty, BigDecimal unitPrice) {
        this.minQty = minQty;
        this.unitPrice = unitPrice;
    }

    public int getMinQty() {
        return minQty;
    }

    public void setMinQty(int minQty) {
        this.minQty = minQty;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }
}
