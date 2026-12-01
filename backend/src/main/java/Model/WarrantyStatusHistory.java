package Model;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "warranty_status_history")
public class WarrantyStatusHistory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "history_id")
    private int id;
    @ManyToOne
    @JoinColumn(name = "ticket_id")
    private WarrantyTicket ticket;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "from_status", length = 30)
    private WarrantyTicket.Status fromStatus;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "to_status", length = 30)
    private WarrantyTicket.Status toStatus;
    @Column(name = "note", length = 2000)
    private String note;
    @Column(name = "changed_by")
    private String changedBy;
    @Column(name = "changed_at")
    private LocalDateTime changedAt;

    public WarrantyStatusHistory() {
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public WarrantyTicket getTicket() {
        return ticket;
    }

    public void setTicket(WarrantyTicket ticket) {
        this.ticket = ticket;
    }

    public WarrantyTicket.Status getFromStatus() {
        return fromStatus;
    }

    public void setFromStatus(WarrantyTicket.Status fromStatus) {
        this.fromStatus = fromStatus;
    }

    public WarrantyTicket.Status getToStatus() {
        return toStatus;
    }

    public void setToStatus(WarrantyTicket.Status toStatus) {
        this.toStatus = toStatus;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public String getChangedBy() {
        return changedBy;
    }

    public void setChangedBy(String changedBy) {
        this.changedBy = changedBy;
    }

    public LocalDateTime getChangedAt() {
        return changedAt;
    }

    public void setChangedAt(LocalDateTime changedAt) {
        this.changedAt = changedAt;
    }
}
