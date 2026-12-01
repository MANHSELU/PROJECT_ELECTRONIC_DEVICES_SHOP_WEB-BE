package Model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_receipt")
public class PaymentReceipt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "receipt_id")
    private Integer id;
    @Column(name = "receipt_code", length = 30, unique = true)
    private String code;
    @ManyToOne
    @JoinColumn(name = "order_id")
    private Order order;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "receipt_type", length = 20)
    private Type type;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "method", length = 20)
    private Method method;
    @Column(name = "amount", precision = 15, scale = 2)
    private BigDecimal amount;
    @Column(name = "note", length = 1000)
    private String note;
    @ManyToOne
    @JoinColumn(name = "shift_id")
    private CashShift shift;
    @ManyToOne
    @JoinColumn(name = "created_by")
    private Users createdBy;
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    @Column(name = "cancelled")
    private Boolean cancelled;
    @Column(name = "cancel_reason", length = 1000)
    private String cancelReason;
    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;
    @ManyToOne
    @JoinColumn(name = "cancelled_by")
    private Users cancelledBy;

    public enum Type {
        DEPOSIT, COLLECT, REFUND
    }

    public enum Method {
        CASH, BANK_TRANSFER
    }

    public PaymentReceipt() {
    }

    public boolean isCancelledReceipt() {
        return Boolean.TRUE.equals(cancelled);
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public Order getOrder() {
        return order;
    }

    public void setOrder(Order order) {
        this.order = order;
    }

    public Type getType() {
        return type;
    }

    public void setType(Type type) {
        this.type = type;
    }

    public Method getMethod() {
        return method;
    }

    public void setMethod(Method method) {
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

    public CashShift getShift() {
        return shift;
    }

    public void setShift(CashShift shift) {
        this.shift = shift;
    }

    public Users getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Users createdBy) {
        this.createdBy = createdBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Boolean getCancelled() {
        return cancelled;
    }

    public void setCancelled(Boolean cancelled) {
        this.cancelled = cancelled;
    }

    public String getCancelReason() {
        return cancelReason;
    }

    public void setCancelReason(String cancelReason) {
        this.cancelReason = cancelReason;
    }

    public LocalDateTime getCancelledAt() {
        return cancelledAt;
    }

    public void setCancelledAt(LocalDateTime cancelledAt) {
        this.cancelledAt = cancelledAt;
    }

    public Users getCancelledBy() {
        return cancelledBy;
    }

    public void setCancelledBy(Users cancelledBy) {
        this.cancelledBy = cancelledBy;
    }
}
