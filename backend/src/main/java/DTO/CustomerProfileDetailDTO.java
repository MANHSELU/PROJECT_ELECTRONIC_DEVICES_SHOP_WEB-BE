package DTO;

import java.util.List;

public class CustomerProfileDetailDTO {
    private CustomerProfileSummaryDTO info;
    private CustomerStatsDTO stats;
    private List<CustomerOrderItemDTO> orders;
    private List<CustomerQuoteItemDTO> quotes;
    private List<CustomerNoteDTO> notes;

    public CustomerProfileDetailDTO() {
    }

    public CustomerProfileSummaryDTO getInfo() {
        return info;
    }

    public void setInfo(CustomerProfileSummaryDTO info) {
        this.info = info;
    }

    public CustomerStatsDTO getStats() {
        return stats;
    }

    public void setStats(CustomerStatsDTO stats) {
        this.stats = stats;
    }

    public List<CustomerOrderItemDTO> getOrders() {
        return orders;
    }

    public void setOrders(List<CustomerOrderItemDTO> orders) {
        this.orders = orders;
    }

    public List<CustomerQuoteItemDTO> getQuotes() {
        return quotes;
    }

    public void setQuotes(List<CustomerQuoteItemDTO> quotes) {
        this.quotes = quotes;
    }

    public List<CustomerNoteDTO> getNotes() {
        return notes;
    }

    public void setNotes(List<CustomerNoteDTO> notes) {
        this.notes = notes;
    }
}
