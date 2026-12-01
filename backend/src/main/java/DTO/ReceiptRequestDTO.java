package DTO;

import Model.PaymentReceipt;

import java.math.BigDecimal;

public class ReceiptRequestDTO {
    private PaymentReceipt.Type type;
    private PaymentReceipt.Method method;
    private BigDecimal amount;
    private String note;

    public ReceiptRequestDTO() {
    }

    public PaymentReceipt.Type getType() {
        return type;
    }

    public void setType(PaymentReceipt.Type type) {
        this.type = type;
    }

    public PaymentReceipt.Method getMethod() {
        return method;
    }

    public void setMethod(PaymentReceipt.Method method) {
        this.method = method;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
