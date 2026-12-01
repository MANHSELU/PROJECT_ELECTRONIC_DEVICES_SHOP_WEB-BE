package DTO;

import java.time.LocalDateTime;

public class CustomerWarrantyStepDTO {
    private String status;
    private LocalDateTime changedAt;

    public CustomerWarrantyStepDTO() {
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getChangedAt() {
        return changedAt;
    }

    public void setChangedAt(LocalDateTime changedAt) {
        this.changedAt = changedAt;
    }
}
