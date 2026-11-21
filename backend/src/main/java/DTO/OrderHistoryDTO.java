package DTO;

import Model.Order;

import java.time.LocalDateTime;

public class OrderHistoryDTO {
    private Order.Status fromStatus;
    private Order.Status toStatus;
    private String changedBy;
    private String note;
    private LocalDateTime changedAt;

    public OrderHistoryDTO() {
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
