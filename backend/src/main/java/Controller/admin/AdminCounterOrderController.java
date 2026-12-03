package Controller.admin;

import DTO.CounterOrderRequestDTO;
import DTO.OrderDTO;
import DTO.UpdateCounterOrderDTO;
import Interface.CounterOrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/orders")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminCounterOrderController {
    @Autowired
    private CounterOrderService counterOrderService;

    @PostMapping
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<OrderDTO> createCounterOrder(Authentication authentication,
                                                       @RequestBody CounterOrderRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.status(201).body(counterOrderService.createCounterOrder(email, request));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<OrderDTO> updateCounterOrder(Authentication authentication, @PathVariable int id,
                                                       @RequestBody UpdateCounterOrderDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(counterOrderService.updateCounterOrder(id, request, email));
    }
}
