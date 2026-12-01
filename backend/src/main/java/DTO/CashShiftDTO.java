package DTO;

import Model.CashShift;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class CashShiftDTO {
    private int id;
    private Integer staffId;
    private String staffName;
    private LocalDateTime openedAt;
    private BigDecimal openingCash;
    private LocalDateTime closedAt;
    private BigDecimal countedCash;
    private BigDecimal expectedCash;
    private BigDecimal difference;
    private BigDecimal cashTotal;
    private BigDecimal cashRefundTotal;
    private BigDecimal bankTotal;
    private BigDecimal refundTotal;
    private int receiptCount;
    private String note;
    private CashShift.Status status;
    private List<PaymentReceiptDTO> receipts;

    public CashShiftDTO() {
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public Integer getStaffId() {
        return staffId;
    }

    public void setStaffId(Integer staffId) {
        this.staffId = staffId;
    }

    public String getStaffName() {
        return staffName;
    }

    public void setStaffName(String staffName) {
        this.staffName = staffName;
    }

    public LocalDateTime getOpenedAt() {
        return openedAt;
    }

    public void setOpenedAt(LocalDateTime openedAt) {
        this.openedAt = openedAt;
    }

    public BigDecimal getOpeningCash() {
        return openingCash;
    }

    public void setOpeningCash(BigDecimal openingCash) {
        this.openingCash = openingCash;
    }

    public LocalDateTime getClosedAt() {
        return closedAt;
    }

    public void setClosedAt(LocalDateTime closedAt) {
        this.closedAt = closedAt;
    }

    public BigDecimal getCountedCash() {
        return countedCash;
    }

    public void setCountedCash(BigDecimal countedCash) {
        this.countedCash = countedCash;
    }

    public BigDecimal getExpectedCash() {
        return expectedCash;
    }

    public void setExpectedCash(BigDecimal expectedCash) {
        this.expectedCash = expectedCash;
    }

    public BigDecimal getDifference() {
        return difference;
    }

    public void setDifference(BigDecimal difference) {
        this.difference = difference;
    }

    public BigDecimal getCashTotal() {
        return cashTotal;
    }

    public void setCashTotal(BigDecimal cashTotal) {
        this.cashTotal = cashTotal;
    }

    public BigDecimal getCashRefundTotal() {
        return cashRefundTotal;
    }

    public void setCashRefundTotal(BigDecimal cashRefundTotal) {
        this.cashRefundTotal = cashRefundTotal;
    }

    public BigDecimal getBankTotal() {
        return bankTotal;
    }

    public void setBankTotal(BigDecimal bankTotal) {
        this.bankTotal = bankTotal;
    }

    public BigDecimal getRefundTotal() {
        return refundTotal;
    }

    public void setRefundTotal(BigDecimal refundTotal) {
        this.refundTotal = refundTotal;
    }

    public int getReceiptCount() {
        return receiptCount;
    }

    public void setReceiptCount(int receiptCount) {
        this.receiptCount = receiptCount;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public CashShift.Status getStatus() {
        return status;
    }

    public void setStatus(CashShift.Status status) {
        this.status = status;
    }

    public List<PaymentReceiptDTO> getReceipts() {
        return receipts;
    }

    public void setReceipts(List<PaymentReceiptDTO> receipts) {
        this.receipts = receipts;
    }
}
