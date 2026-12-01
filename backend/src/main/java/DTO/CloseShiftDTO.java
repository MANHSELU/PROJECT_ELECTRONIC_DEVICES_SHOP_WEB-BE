package DTO;

import java.math.BigDecimal;

public class CloseShiftDTO {
    private BigDecimal countedCash;
    private String note;

    public CloseShiftDTO() {
    }

    public BigDecimal getCountedCash() {
        return countedCash;
    }

    public void setCountedCash(BigDecimal countedCash) {
        this.countedCash = countedCash;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
