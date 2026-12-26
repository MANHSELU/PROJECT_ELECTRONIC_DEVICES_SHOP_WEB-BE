package DTO;

import Model.Order;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class OrderDTO {
    private BigDecimal refundDue;
    private int orderId;
    private String orderCode;
    private Order.Status status;
    private Order.PaymentMethod paymentMethod;
    private Order.PaymentStatus paymentStatus;
    private String receiverName;
    private String receiverPhone;
    private String shippingAddress;
    private BigDecimal shippingFee;
    private BigDecimal totalPrice;
    private String voucherCode;
    private BigDecimal discountAmount;
    private String trackingCode;
    private String shippingUnit;
    private LocalDateTime createdAt;
    private List<OrderDetailDTO> items;
    private List<OrderHistoryDTO> history;
    private Order.Source source;
    private String customerName;
    private String customerPhone;
    private BigDecimal depositAmount;
    private BigDecimal remaining;
    private BigDecimal paidAmount;
    private boolean needsAssembly;
    private boolean pickupAtStore;
    private String note;
    private Integer quoteId;
    private String quoteCode;
    private String createdByName;
    private Integer assignedTechnicianId;
    private String assignedTechnicianName;
    private String assemblyNote;
    private LocalDateTime assemblyStartedAt;
    private LocalDateTime assemblyFinishedAt;

    public OrderDTO() {
    }

    public int getOrderId() {
        return orderId;
    }

    public void setOrderId(int orderId) {
        this.orderId = orderId;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public void setOrderCode(String orderCode) {
        this.orderCode = orderCode;
    }

    public Order.Status getStatus() {
        return status;
    }

    public void setStatus(Order.Status status) {
        this.status = status;
    }

    public Order.PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(Order.PaymentMethod paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public Order.PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(Order.PaymentStatus paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public String getReceiverName() {
        return receiverName;
    }

    public void setReceiverName(String receiverName) {
        this.receiverName = receiverName;
    }

    public String getReceiverPhone() {
        return receiverPhone;
    }

    public void setReceiverPhone(String receiverPhone) {
        this.receiverPhone = receiverPhone;
    }

    public String getShippingAddress() {
        return shippingAddress;
    }

    public void setShippingAddress(String shippingAddress) {
        this.shippingAddress = shippingAddress;
    }

    public BigDecimal getShippingFee() {
        return shippingFee;
    }

    public void setShippingFee(BigDecimal shippingFee) {
        this.shippingFee = shippingFee;
    }

    public BigDecimal getTotalPrice() {
        return totalPrice;
    }

    public void setTotalPrice(BigDecimal totalPrice) {
        this.totalPrice = totalPrice;
    }

    public String getVoucherCode() {
        return voucherCode;
    }

    public void setVoucherCode(String voucherCode) {
        this.voucherCode = voucherCode;
    }

    public BigDecimal getDiscountAmount() {
        return discountAmount;
    }

    public void setDiscountAmount(BigDecimal discountAmount) {
        this.discountAmount = discountAmount;
    }

    public String getTrackingCode() {
        return trackingCode;
    }

    public void setTrackingCode(String trackingCode) {
        this.trackingCode = trackingCode;
    }

    public String getShippingUnit() {
        return shippingUnit;
    }

    public void setShippingUnit(String shippingUnit) {
        this.shippingUnit = shippingUnit;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public List<OrderDetailDTO> getItems() {
        return items;
    }

    public void setItems(List<OrderDetailDTO> items) {
        this.items = items;
    }

    public List<OrderHistoryDTO> getHistory() {
        return history;
    }

    public void setHistory(List<OrderHistoryDTO> history) {
        this.history = history;
    }

    public Order.Source getSource() {
        return source;
    }

    public void setSource(Order.Source source) {
        this.source = source;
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

    public BigDecimal getDepositAmount() {
        return depositAmount;
    }

    public void setDepositAmount(BigDecimal depositAmount) {
        this.depositAmount = depositAmount;
    }

    public BigDecimal getRemaining() {
        return remaining;
    }

    public void setRemaining(BigDecimal remaining) {
        this.remaining = remaining;
    }

    public BigDecimal getPaidAmount() {
        return paidAmount;
    }

    public void setPaidAmount(BigDecimal paidAmount) {
        this.paidAmount = paidAmount;
    }

    public boolean isNeedsAssembly() {
        return needsAssembly;
    }

    public void setNeedsAssembly(boolean needsAssembly) {
        this.needsAssembly = needsAssembly;
    }

    public boolean isPickupAtStore() {
        return pickupAtStore;
    }

    public void setPickupAtStore(boolean pickupAtStore) {
        this.pickupAtStore = pickupAtStore;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public Integer getQuoteId() {
        return quoteId;
    }

    public void setQuoteId(Integer quoteId) {
        this.quoteId = quoteId;
    }

    public String getQuoteCode() {
        return quoteCode;
    }

    public void setQuoteCode(String quoteCode) {
        this.quoteCode = quoteCode;
    }

    public String getCreatedByName() {
        return createdByName;
    }

    public void setCreatedByName(String createdByName) {
        this.createdByName = createdByName;
    }

    public Integer getAssignedTechnicianId() {
        return assignedTechnicianId;
    }

    public void setAssignedTechnicianId(Integer assignedTechnicianId) {
        this.assignedTechnicianId = assignedTechnicianId;
    }

    public String getAssignedTechnicianName() {
        return assignedTechnicianName;
    }

    public void setAssignedTechnicianName(String assignedTechnicianName) {
        this.assignedTechnicianName = assignedTechnicianName;
    }

    public String getAssemblyNote() {
        return assemblyNote;
    }

    public void setAssemblyNote(String assemblyNote) {
        this.assemblyNote = assemblyNote;
    }

    public LocalDateTime getAssemblyStartedAt() {
        return assemblyStartedAt;
    }

    public void setAssemblyStartedAt(LocalDateTime assemblyStartedAt) {
        this.assemblyStartedAt = assemblyStartedAt;
    }

    public LocalDateTime getAssemblyFinishedAt() {
        return assemblyFinishedAt;
    }

    public void setAssemblyFinishedAt(LocalDateTime assemblyFinishedAt) {
        this.assemblyFinishedAt = assemblyFinishedAt;
    }

    public BigDecimal getRefundDue() {
        return refundDue;
    }

    public void setRefundDue(BigDecimal refundDue) {
        this.refundDue = refundDue;
    }
}
