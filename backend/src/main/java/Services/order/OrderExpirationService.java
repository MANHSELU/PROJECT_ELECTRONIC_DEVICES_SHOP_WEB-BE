package Services.order;

import Model.Order;
import Repository.product.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

// Job tự hủy các đơn chưa thanh toán quá hạn (chạy mỗi 60 giây)
@Service
public class OrderExpirationService {
    private static final int BANK_TRANSFER_MINUTES = 24 * 60;
    private static final int VNPAY_MINUTES = 15;

    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private OrderCancelService orderCancelService;

    @Scheduled(fixedDelay = 60000)
    public void cancelExpiredOrders() {
        cancelExpired(Order.PaymentMethod.BANK_TRANSFER, BANK_TRANSFER_MINUTES, "Quá 24 giờ chưa thanh toán");
        cancelExpired(Order.PaymentMethod.VNPAY, VNPAY_MINUTES, "Quá 15 phút chưa thanh toán");
    }

    private void cancelExpired(Order.PaymentMethod method, int minutes, String note) {
        LocalDateTime limit = LocalDateTime.now().minusMinutes(minutes);
        List<Order> expiredOrders = orderRepository.findByStatusAndPaymentMethodAndPaymentStatusAndCreatedAtBefore(
                Order.Status.PENDING, method, Order.PaymentStatus.UNPAID, limit);
        for (Order order : expiredOrders) {
            if (order.getSource() == Order.Source.STAFF) {
                continue;
            }
            try {
                orderCancelService.cancelOrder(order.getOrder_id(), "system", note);
            } catch (Exception ex) {
                System.out.println("Không hủy được đơn " + order.getOrderCode() + ": " + ex.getMessage());
            }
        }
    }
}
