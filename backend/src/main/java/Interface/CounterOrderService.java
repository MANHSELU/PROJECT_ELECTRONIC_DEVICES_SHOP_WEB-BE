package Interface;

import DTO.CounterOrderRequestDTO;
import DTO.CustomerLookupDTO;
import DTO.OrderDTO;
import DTO.TodoDTO;
import DTO.UpdateCounterOrderDTO;

import java.util.List;

public interface CounterOrderService {
    OrderDTO createCounterOrder(String actorEmail, CounterOrderRequestDTO request);

    OrderDTO updateCounterOrder(int orderId, UpdateCounterOrderDTO request, String actorEmail);

    TodoDTO getTodo();

    List<CustomerLookupDTO> searchCustomers(String keyword);
}
