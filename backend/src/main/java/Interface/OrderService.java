package Interface;

import DTO.CreateOrderDTO;
import DTO.OrderDTO;
import DTO.OrderPageDTO;
import DTO.PaymentInfoDTO;

public interface OrderService {
    OrderDTO createOrder(String email, CreateOrderDTO request);

    OrderPageDTO getMyOrders(String email, int page, int size);

    OrderDTO getMyOrder(String email, int orderId);

    OrderDTO cancelMyOrder(String email, int orderId);

    PaymentInfoDTO getPaymentInfo(String email, int orderId);
}
