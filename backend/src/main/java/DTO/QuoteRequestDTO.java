package DTO;

import java.time.LocalDateTime;
import java.util.List;

public class QuoteRequestDTO {
    private Integer customerId;
    private String customerName;
    private String customerPhone;
    private String customerNote;
    private LocalDateTime validUntil;
    private String note;
    private List<QuoteLineRequestDTO> lines;

    public QuoteRequestDTO() {
    }

    public Integer getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Integer customerId) {
        this.customerId = customerId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerPhone() {
        return customerPhone;
    }

    public void setCustomerPhone(String customerPhone) {
        this.customerPhone = customerPhone;
    }

    public String getCustomerNote() {
        return customerNote;
    }

    public void setCustomerNote(String customerNote) {
        this.customerNote = customerNote;
    }

    public LocalDateTime getValidUntil() {
        return validUntil;
    }

    public void setValidUntil(LocalDateTime validUntil) {
        this.validUntil = validUntil;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public List<QuoteLineRequestDTO> getLines() {
        return lines;
    }

    public void setLines(List<QuoteLineRequestDTO> lines) {
        this.lines = lines;
    }
}
