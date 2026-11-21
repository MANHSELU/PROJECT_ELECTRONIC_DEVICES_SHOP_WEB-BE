package Model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "order_status_history")
public class OrderStatusHistory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "history_id")
    private int history_id;
    @ManyToOne
    @JoinColumn(name = "order_id")
    private Order order;
    @Enumerated(EnumType.STRING)
    @Column(name = "from_status", length = 20)
    private Order.Status fromStatus;
    @Enumerated(EnumType.STRING)
    @Column(name = "to_status", length = 20)
    private Order.Status toStatus;
    @Column(name = "changed_by")
    private String changedBy;
    @Column(name = "note")
    private String note;
    @Column(name = "changed_at")
    private LocalDateTime changedAt;

    public OrderStatusHistory() {
    }

    public int getHistory_id() {
        return history_id;
    }

    public void setHistory_id(int history_id) {
        this.history_id = history_id;
    }

    public Order getOrder() {
        return order;
    }

    public void setOrder(Order order) {
        this.order = order;
    }

    public Order.Status getFromStatus() {
        return fromStatus;
    }

    public void setFromStatus(Order.Status fromStatus) {
        this.fromStatus = fromStatus;
    }

    public Order.Status getToStatus() {
        return toStatus;
    }

    public void setToStatus(Order.Status toStatus) {
        this.toStatus = toStatus;
    }

    public String getChangedBy() {
        return changedBy;
    }

    public void setChangedBy(String changedBy) {
        this.changedBy = changedBy;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public LocalDateTime getChangedAt() {
        return changedAt;
    }

    public void setChangedAt(LocalDateTime changedAt) {
        this.changedAt = changedAt;
    }
}
