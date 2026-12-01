package DTO;

import java.math.BigDecimal;

public class OpenShiftDTO {
    private BigDecimal openingCash;

    public OpenShiftDTO() {
    }

    public BigDecimal getOpeningCash() {
        return openingCash;
    }

    public void setOpeningCash(BigDecimal openingCash) {
        this.openingCash = openingCash;
    }
}
