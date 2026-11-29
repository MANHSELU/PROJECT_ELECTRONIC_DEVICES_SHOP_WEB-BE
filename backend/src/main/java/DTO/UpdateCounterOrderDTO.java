package DTO;

import Model.Order;

import java.math.BigDecimal;

public class UpdateCounterOrderDTO {
    private BigDecimal depositAmount;
    private Boolean needsAssembly;
    private String note;
    private String shippingAddress;
    private Order.PaymentMethod paymentMethod;
    private Boolean pickupAtStore;

    public UpdateCounterOrderDTO() {
    }

    public BigDecimal getDepositAmount() {
        return depositAmount;
    }

    public void setDepositAmount(BigDecimal depositAmount) {
        this.depositAmount = depositAmount;
    }

    public Boolean getNeedsAssembly() {
        return needsAssembly;
    }

    public void setNeedsAssembly(Boolean needsAssembly) {
        this.needsAssembly = needsAssembly;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public String getShippingAddress() {
        return shippingAddress;
    }

    public void setShippingAddress(String shippingAddress) {
        this.shippingAddress = shippingAddress;
    }

    public Order.PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(Order.PaymentMethod paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public Boolean getPickupAtStore() {
        return pickupAtStore;
    }

    public void setPickupAtStore(Boolean pickupAtStore) {
        this.pickupAtStore = pickupAtStore;
    }
}
