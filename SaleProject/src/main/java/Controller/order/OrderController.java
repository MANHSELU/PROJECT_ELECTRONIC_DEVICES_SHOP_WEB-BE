package Controller.order;

import DTO.CreateOrderDTO;
import DTO.OrderDTO;
import DTO.OrderPageDTO;
import DTO.PaymentInfoDTO;
import Interface.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
@PreAuthorize("hasRole('MEMBER')")
public class OrderController {
    @Autowired
    private OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderDTO> createOrder(Authentication authentication, @RequestBody CreateOrderDTO request) {
        String email = (String) authentication.getPrincipal();
        OrderDTO order = orderService.createOrder(email, request);
        return ResponseEntity.status(201).body(order);
    }

    @GetMapping
    public ResponseEntity<OrderPageDTO> getMyOrders(Authentication authentication,
                                                    @RequestParam(defaultValue = "0") int page,
                                                    @RequestParam(defaultValue = "10") int size) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(orderService.getMyOrders(email, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDTO> getMyOrder(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(orderService.getMyOrder(email, id));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<OrderDTO> cancelOrder(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(orderService.cancelMyOrder(email, id));
    }

    @GetMapping("/{id}/payment-info")
    public ResponseEntity<PaymentInfoDTO> getPaymentInfo(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(orderService.getPaymentInfo(email, id));
    }
}
