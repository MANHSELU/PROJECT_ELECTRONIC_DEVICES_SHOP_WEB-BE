package DTO;

import java.math.BigDecimal;

public class PublicSettingsDTO {
    private BigDecimal shippingFee;
    private BigDecimal freeShipThreshold;
    private int lowStockThreshold;

    public PublicSettingsDTO() {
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

    public int getLowStockThreshold() {
        return lowStockThreshold;
    }

    public void setLowStockThreshold(int lowStockThreshold) {
        this.lowStockThreshold = lowStockThreshold;
    }
}
