package Services.warranty;

import Model.Order;
import Model.OrderStatusHistory;
import Repository.product.OrderStatusHistoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class WarrantyDateCalculator {
    @Autowired
    private OrderStatusHistoryRepository orderStatusHistoryRepository;

    public LocalDateTime findSoldAt(Order order) {
        LocalDateTime deliveredAt = findDeliveredAt(order);
        if (deliveredAt != null) {
            return deliveredAt;
        }
        if (order.getCreatedAt() != null) {
            return order.getCreatedAt();
        }
        return order.getOrder_Date();
    }

    public LocalDateTime calcWarrantyUntil(LocalDateTime soldAt, Integer warrantyMonths) {
        if (soldAt == null || warrantyMonths == null) {
            return null;
        }
        return soldAt.plusMonths(warrantyMonths);
    }

    public Boolean checkInWarranty(LocalDateTime warrantyUntil, LocalDateTime now) {
        if (warrantyUntil == null) {
            return null;
        }
        return !now.isAfter(warrantyUntil);
    }

    private LocalDateTime findDeliveredAt(Order order) {
        List<OrderStatusHistory> histories = orderStatusHistoryRepository.findByOrderOrderByChangedAtAsc(order);
        LocalDateTime deliveredAt = null;
        for (OrderStatusHistory history : histories) {
            if (history.getToStatus() == Order.Status.DELIVERED && history.getChangedAt() != null) {
                deliveredAt = history.getChangedAt();
            }
        }
        return deliveredAt;
    }
}
