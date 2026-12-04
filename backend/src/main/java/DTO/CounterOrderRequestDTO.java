package DTO;

import Model.Order;
import Model.PaymentReceipt;

import java.math.BigDecimal;

public class CounterOrderRequestDTO {
    private Integer quoteId;
    private BigDecimal shippingFee;
    private BigDecimal depositAmount;
    private boolean needsAssembly;
    private Order.PaymentMethod paymentMethod;
    private boolean pickupAtStore;
    private String shippingAddress;
    private String note;
    private PaymentReceipt.Method depositMethod;

    public CounterOrderRequestDTO() {
    }

    public PaymentReceipt.Method getDepositMethod() {
        return depositMethod;
    }

    public void setDepositMethod(PaymentReceipt.Method depositMethod) {
        this.depositMethod = depositMethod;
    }

    public Integer getQuoteId() {
        return quoteId;
    }

    public void setQuoteId(Integer quoteId) {
        this.quoteId = quoteId;
    }

    public BigDecimal getShippingFee() {
        return shippingFee;
    }

    public void setShippingFee(BigDecimal shippingFee) {
        this.shippingFee = shippingFee;
    }

    public BigDecimal getDepositAmount() {
        return depositAmount;
    }

    public void setDepositAmount(BigDecimal depositAmount) {
        this.depositAmount = depositAmount;
    }

    public boolean isNeedsAssembly() {
        return needsAssembly;
    }

    public void setNeedsAssembly(boolean needsAssembly) {
        this.needsAssembly = needsAssembly;
    }

    public Order.PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(Order.PaymentMethod paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public boolean isPickupAtStore() {
        return pickupAtStore;
    }

    public void setPickupAtStore(boolean pickupAtStore) {
        this.pickupAtStore = pickupAtStore;
    }

    public String getShippingAddress() {
        return shippingAddress;
    }

    public void setShippingAddress(String shippingAddress) {
        this.shippingAddress = shippingAddress;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
