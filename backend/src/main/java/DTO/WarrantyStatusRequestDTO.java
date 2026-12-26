package DTO;

import Model.PaymentReceipt;
import java.math.BigDecimal;
import java.time.LocalDate;

public class WarrantyStatusRequestDTO {
    private PaymentReceipt.Method refundMethod;
    private String status;
    private String note;
    private Integer supplierId;
    private LocalDate expectedReturnDate;
    private String resolution;
    private BigDecimal refundAmount;

    public WarrantyStatusRequestDTO() {
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public Integer getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(Integer supplierId) {
        this.supplierId = supplierId;
    }

    public LocalDate getExpectedReturnDate() {
        return expectedReturnDate;
    }

    public void setExpectedReturnDate(LocalDate expectedReturnDate) {
        this.expectedReturnDate = expectedReturnDate;
    }

    public String getResolution() {
        return resolution;
    }

    public void setResolution(String resolution) {
        this.resolution = resolution;
    }

    public BigDecimal getRefundAmount() {
        return refundAmount;
    }

    public void setRefundAmount(BigDecimal refundAmount) {
        this.refundAmount = refundAmount;
    }

    public PaymentReceipt.Method getRefundMethod() {
        return refundMethod;
    }

    public void setRefundMethod(PaymentReceipt.Method refundMethod) {
        this.refundMethod = refundMethod;
    }
}
