package DTO;

import java.util.List;
import java.util.Map;

public class WarrantyPageDTO {
    private List<WarrantySummaryDTO> items;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private Map<String, Long> statusCounts;

    public WarrantyPageDTO() {
    }

    public List<WarrantySummaryDTO> getItems() {
        return items;
    }

    public void setItems(List<WarrantySummaryDTO> items) {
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

    public Map<String, Long> getStatusCounts() {
        return statusCounts;
    }

    public void setStatusCounts(Map<String, Long> statusCounts) {
        this.statusCounts = statusCounts;
    }
}
