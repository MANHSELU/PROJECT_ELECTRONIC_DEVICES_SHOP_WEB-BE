package DTO;

import java.math.BigDecimal;

// Dùng cho cả GET (trả về) và PATCH (trường nào null thì không sửa)
public class SettingsDTO {
    private BigDecimal shippingFee;
    private BigDecimal freeShipThreshold;
    private Integer lowStockThreshold;
    private BankInfoDTO bank;

    public SettingsDTO() {
    }

    public BigDecimal getShippingFee() {
        return shippingFee;
    }

    public void setShippingFee(BigDecimal shippingFee) {
        this.shippingFee = shippingFee;
    }

    public BigDecimal getFreeShipThreshold() {
        return freeShipThreshold;
    }

    public void setFreeShipThreshold(BigDecimal freeShipThreshold) {
        this.freeShipThreshold = freeShipThreshold;
    }

    public Integer getLowStockThreshold() {
        return lowStockThreshold;
    }

    public void setLowStockThreshold(Integer lowStockThreshold) {
        this.lowStockThreshold = lowStockThreshold;
    }

    public BankInfoDTO getBank() {
        return bank;
    }

    public void setBank(BankInfoDTO bank) {
        this.bank = bank;
    }
}
