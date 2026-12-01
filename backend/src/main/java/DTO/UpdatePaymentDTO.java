package DTO;

import Model.Order;
import Model.PaymentReceipt;

public class UpdatePaymentDTO {
    private Order.PaymentStatus paymentStatus;
    private PaymentReceipt.Method method;
    private String note;

    public UpdatePaymentDTO() {
    }

    public Order.PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(Order.PaymentStatus paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public PaymentReceipt.Method getMethod() {
        return method;
    }

    public void setMethod(PaymentReceipt.Method method) {
        this.method = method;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
