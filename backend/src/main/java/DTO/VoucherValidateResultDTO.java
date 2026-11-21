package DTO;

import java.math.BigDecimal;

public class VoucherValidateResultDTO {
    private boolean valid;
    private BigDecimal discountAmount;
    private String message;

    public VoucherValidateResultDTO() {
    }

    public boolean isValid() {
        return valid;
    }

    public void setValid(boolean valid) {
        this.valid = valid;
    }

    public BigDecimal getDiscountAmount() {
        return discountAmount;
    }

    public void setDiscountAmount(BigDecimal discountAmount) {
        this.discountAmount = discountAmount;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
