package DTO;

import java.math.BigDecimal;
import java.util.List;

public class PaymentReceiptPageDTO {
    private List<PaymentReceiptDTO> items;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private BigDecimal cashIn;
    private BigDecimal cashOut;
    private BigDecimal bankIn;
    private BigDecimal bankOut;
    private int receiptCount;

    public PaymentReceiptPageDTO() {
    }

    public List<PaymentReceiptDTO> getItems() {
        return items;
    }

    public void setItems(List<PaymentReceiptDTO> items) {
        this.items = items;
    }

    public int getPage() {
        return page;
    }

    public void setPage(int page) {
        this.page = page;
    }

    public int getSize() {
        return size;
    }

    public void setSize(int size) {
        this.size = size;
    }

    public long getTotalElements() {
        return totalElements;
    }

    public void setTotalElements(long totalElements) {
        this.totalElements = totalElements;
    }

    public int getTotalPages() {
        return totalPages;
    }

    public void setTotalPages(int totalPages) {
        this.totalPages = totalPages;
    }

    public BigDecimal getCashIn() {
        return cashIn;
    }

    public void setCashIn(BigDecimal cashIn) {
        this.cashIn = cashIn;
    }

    public BigDecimal getCashOut() {
        return cashOut;
    }

    public void setCashOut(BigDecimal cashOut) {
        this.cashOut = cashOut;
    }

    public BigDecimal getBankIn() {
        return bankIn;
    }

    public void setBankIn(BigDecimal bankIn) {
        this.bankIn = bankIn;
    }

    public BigDecimal getBankOut() {
        return bankOut;
    }

    public void setBankOut(BigDecimal bankOut) {
        this.bankOut = bankOut;
    }

    public int getReceiptCount() {
        return receiptCount;
    }

    public void setReceiptCount(int receiptCount) {
        this.receiptCount = receiptCount;
    }
}
