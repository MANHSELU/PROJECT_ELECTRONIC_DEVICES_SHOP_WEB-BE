package DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class CustomerProfileSummaryDTO {
    private String key;
    private String name;
    private String phone;
    private String email;
    private boolean hasAccount;
    private Integer userId;
    private long orderCount;
    private BigDecimal totalSpent;
    private LocalDateTime lastOrderAt;
    private long openQuoteCount;

    public CustomerProfileSummaryDTO() {
    }

    public String getKey() {
        return key;
    }

    public void setKey(String key) {
        this.key = key;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public boolean isHasAccount() {
        return hasAccount;
    }

    public void setHasAccount(boolean hasAccount) {
        this.hasAccount = hasAccount;
    }

    public Integer getUserId() {
        return userId;
    }

    public void setUserId(Integer userId) {
        this.userId = userId;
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

    public LocalDateTime getLastOrderAt() {
        return lastOrderAt;
    }

    public void setLastOrderAt(LocalDateTime lastOrderAt) {
        this.lastOrderAt = lastOrderAt;
    }

    public long getOpenQuoteCount() {
        return openQuoteCount;
    }

    public void setOpenQuoteCount(long openQuoteCount) {
        this.openQuoteCount = openQuoteCount;
    }
}
