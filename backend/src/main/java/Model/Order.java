package Model;

import java.math.BigDecimal;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "orders")
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "order_id")
    private int order_id;
    @ManyToOne
    @JoinColumn(name = "user_id")
    private Users users;
    @OneToMany(mappedBy = "order")
    @OrderBy("orderDetail_id ASC")
    private List<OrderDetail> orderDetails;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "status", length = 30)
    private Status status;
    @Column(name = "order_Date")
    private LocalDateTime order_Date;
    @Column(name = "total_price", precision = 15, scale = 2)
    private BigDecimal total_price;
    @Column(name = "order_code", unique = true, length = 30)
    private String orderCode;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "payment_method", length = 20)
    private PaymentMethod paymentMethod;
    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", length = 20)
    private PaymentStatus paymentStatus;
    @Column(name = "receiver_name")
    private String receiverName;
    @Column(name = "receiver_phone", length = 20)
    private String receiverPhone;
    @Column(name = "shipping_address")
    private String shippingAddress;
    @Column(name = "shipping_fee", precision = 15, scale = 2)
    private BigDecimal shippingFee;
    @Column(name = "voucher_code", length = 30)
    private String voucherCode;
    @Column(name = "discount_amount", precision = 15, scale = 2)
    private BigDecimal discountAmount = BigDecimal.ZERO;
    @Column(name = "tracking_code")
    private String trackingCode;
    @Column(name = "shipping_unit")
    private String shippingUnit;
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "source", length = 20)
    private Source source = Source.WEB;
    @ManyToOne
    @JoinColumn(name = "created_by")
    private Users createdBy;
    @Column(name = "customer_name")
    private String customerName;
    @Column(name = "customer_phone", length = 20)
    private String customerPhone;
    @Column(name = "needs_assembly")
    private boolean needsAssembly;
    @Column(name = "deposit_amount", precision = 15, scale = 2)
    private BigDecimal depositAmount = BigDecimal.ZERO;
    @ManyToOne
    @JoinColumn(name = "assigned_technician_id")
    private Users assignedTechnician;
    @Column(name = "assembly_note", length = 2000)
    private String assemblyNote;
    @Column(name = "assembly_started_at")
    private LocalDateTime assemblyStartedAt;
    @Column(name = "assembly_finished_at")
    private LocalDateTime assemblyFinishedAt;
    @ManyToOne
    @JoinColumn(name = "quote_id")
    private Quote quote;
    @Column(name = "pickup_at_store")
    private boolean pickupAtStore;
    @Column(name = "order_note", length = 2000)
    private String note;
    @Column(name = "paid_amount", precision = 15, scale = 2)
    private BigDecimal paidAmount;

    public enum Status {
        PENDING, WAITING_STOCK, WAITING_ASSEMBLY, ASSEMBLING, READY, SHIPPING, DELIVERED, CANCELLED;
    }

    public enum PaymentMethod {
        COD, BANK_TRANSFER, VNPAY, CASH;
    }

    public enum PaymentStatus {
        UNPAID, PAID, FAILED, REFUNDED;
    }

    public enum Source {
        WEB, STAFF;
    }

    public Order() {
    }

    public Order(int order_id, Users users, List<OrderDetail> orderDetails, Status status, LocalDateTime order_Date, BigDecimal total_price) {
        this.order_id = order_id;
        this.users = users;
        this.orderDetails = orderDetails;
        this.status = status;
        this.order_Date = order_Date;
        this.total_price = total_price;
    }

    public int getOrder_id() {
        return order_id;
    }

    public void setOrder_id(int order_id) {
        this.order_id = order_id;
    }

    public Users getUsers() {
        return users;
    }

    public void setUsers(Users users) {
        this.users = users;
    }

    public List<OrderDetail> getOrderDetails() {
        return orderDetails;
    }

    public void setOrderDetails(List<OrderDetail> orderDetails) {
        this.orderDetails = orderDetails;
    }

    public Status getStatus() {
        return status;
    }

    public void setStatus(Status status) {
        this.status = status;
    }

    public LocalDateTime getOrder_Date() {
        return order_Date;
    }

    public void setOrder_Date(LocalDateTime order_Date) {
        this.order_Date = order_Date;
    }

    public BigDecimal getTotal_price() {
        return total_price;
    }

    public void setTotal_price(BigDecimal total_price) {
        this.total_price = total_price;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public void setOrderCode(String orderCode) {
        this.orderCode = orderCode;
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(PaymentMethod paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(PaymentStatus paymentStatus) {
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

    public Source getSource() {
        return source;
    }

    public void setSource(Source source) {
        this.source = source;
    }

    public Users getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Users createdBy) {
        this.createdBy = createdBy;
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

    public boolean isNeedsAssembly() {
        return needsAssembly;
    }

    public void setNeedsAssembly(boolean needsAssembly) {
        this.needsAssembly = needsAssembly;
    }

    public BigDecimal getDepositAmount() {
        return depositAmount;
    }

    public void setDepositAmount(BigDecimal depositAmount) {
        this.depositAmount = depositAmount;
    }

    public Users getAssignedTechnician() {
        return assignedTechnician;
    }

    public void setAssignedTechnician(Users assignedTechnician) {
        this.assignedTechnician = assignedTechnician;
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

    public Quote getQuote() {
        return quote;
    }

    public void setQuote(Quote quote) {
        this.quote = quote;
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

    public BigDecimal getPaidAmount() {
        return paidAmount;
    }

    public void setPaidAmount(BigDecimal paidAmount) {
        this.paidAmount = paidAmount;
    }
}
