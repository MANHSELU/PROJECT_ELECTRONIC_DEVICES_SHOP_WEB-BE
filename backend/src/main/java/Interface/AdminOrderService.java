package Interface;

import DTO.OrderDTO;
import DTO.OrderPageDTO;
import DTO.UpdateOrderStatusDTO;
import DTO.UpdatePaymentDTO;
import Model.Order;

import java.time.LocalDate;

public interface AdminOrderService {
    OrderPageDTO searchOrders(Order.Status status, String keyword, LocalDate fromDate, LocalDate toDate, boolean needRefund, int page, int size);

    OrderDTO getOrder(int orderId);

    OrderDTO updateStatus(int orderId, UpdateOrderStatusDTO request, String adminEmail);

    OrderDTO updatePayment(int orderId, UpdatePaymentDTO request, String actorEmail);
}
