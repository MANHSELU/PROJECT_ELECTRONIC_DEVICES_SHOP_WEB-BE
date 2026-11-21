package DTO;

import java.math.BigDecimal;

public class VoucherValidateRequestDTO {
    private String code;
    private BigDecimal subtotal;

    public VoucherValidateRequestDTO() {
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public void setSubtotal(BigDecimal subtotal) {
        this.subtotal = subtotal;
    }
}
