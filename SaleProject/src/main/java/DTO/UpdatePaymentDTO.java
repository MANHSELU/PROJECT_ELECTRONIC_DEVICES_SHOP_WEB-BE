package DTO;

import Model.Order;

public class UpdatePaymentDTO {
    private Order.PaymentStatus paymentStatus;

    public UpdatePaymentDTO() {
    }

    public Order.PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(Order.PaymentStatus paymentStatus) {
        this.paymentStatus = paymentStatus;
    }
}
