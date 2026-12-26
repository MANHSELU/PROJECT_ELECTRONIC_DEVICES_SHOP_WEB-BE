package Controller.order;

import DTO.OrderDTO;
import DTO.OrderPageDTO;
import DTO.UpdateOrderStatusDTO;
import DTO.UpdatePaymentDTO;
import Interface.AdminOrderService;
import Model.Order;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin/orders")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminOrderController {
    @Autowired
    private AdminOrderService adminOrderService;

    @GetMapping
    public ResponseEntity<OrderPageDTO> searchOrders(
            @RequestParam(required = false) Order.Status status,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "false") boolean needRefund,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(adminOrderService.searchOrders(status, keyword, fromDate, toDate, needRefund, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDTO> getOrder(@PathVariable int id) {
        return ResponseEntity.ok(adminOrderService.getOrder(id));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<OrderDTO> updateStatus(Authentication authentication, @PathVariable int id,
                                                 @RequestBody UpdateOrderStatusDTO request) {
        String adminEmail = (String) authentication.getPrincipal();
        return ResponseEntity.ok(adminOrderService.updateStatus(id, request, adminEmail));
    }

    @PatchMapping("/{id}/payment")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<OrderDTO> updatePayment(Authentication authentication, @PathVariable int id,
                                                  @RequestBody UpdatePaymentDTO request) {
        String actorEmail = (String) authentication.getPrincipal();
        return ResponseEntity.ok(adminOrderService.updatePayment(id, request, actorEmail));
    }
}
