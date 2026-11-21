package DTO;

import java.util.List;

public class NotificationPageDTO {
    private List<NotificationDTO> items;
    private long unreadCount;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;

    public List<NotificationDTO> getItems() {
        return items;
    }

    public void setItems(List<NotificationDTO> items) {
        this.items = items;
    }

    public long getUnreadCount() {
        return unreadCount;
    }

    public void setUnreadCount(long unreadCount) {
        this.unreadCount = unreadCount;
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
}
