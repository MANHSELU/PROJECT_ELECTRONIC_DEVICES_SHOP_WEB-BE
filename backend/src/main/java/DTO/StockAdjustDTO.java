package DTO;

public class StockAdjustDTO {
    private Integer quantityChange;
    private String reason;

    public StockAdjustDTO() {
    }

    public Integer getQuantityChange() {
        return quantityChange;
    }

    public void setQuantityChange(Integer quantityChange) {
        this.quantityChange = quantityChange;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
