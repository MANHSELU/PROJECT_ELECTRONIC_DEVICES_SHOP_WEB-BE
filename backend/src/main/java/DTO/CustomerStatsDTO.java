package DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class CustomerStatsDTO {
    private long orderCount;
    private BigDecimal totalSpent;
    private BigDecimal averageOrderValue;
    private LocalDateTime firstOrderAt;
    private LocalDateTime lastOrderAt;
    private long cancelledCount;

    public CustomerStatsDTO() {
    }

    public long getOrderCount() {
        return orderCount;
    }

    public void setOrderCount(long orderCount) {
        this.orderCount = orderCount;
    }

    public BigDecimal getTotalSpent() {
        return totalSpent;
    }

    public void setTotalSpent(BigDecimal totalSpent) {
        this.totalSpent = totalSpent;
    }

    public BigDecimal getAverageOrderValue() {
        return averageOrderValue;
    }

    public void setAverageOrderValue(BigDecimal averageOrderValue) {
        this.averageOrderValue = averageOrderValue;
    }

    public LocalDateTime getFirstOrderAt() {
        return firstOrderAt;
    }

    public void setFirstOrderAt(LocalDateTime firstOrderAt) {
        this.firstOrderAt = firstOrderAt;
    }

    public LocalDateTime getLastOrderAt() {
        return lastOrderAt;
    }

    public void setLastOrderAt(LocalDateTime lastOrderAt) {
        this.lastOrderAt = lastOrderAt;
    }

    public long getCancelledCount() {
        return cancelledCount;
    }

    public void setCancelledCount(long cancelledCount) {
        this.cancelledCount = cancelledCount;
    }
}
