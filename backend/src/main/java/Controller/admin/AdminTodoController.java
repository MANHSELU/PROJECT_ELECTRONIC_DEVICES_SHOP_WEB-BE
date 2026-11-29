package Controller.admin;

import DTO.CustomerLookupDTO;
import DTO.TodoDTO;
import Interface.CounterOrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminTodoController {
    @Autowired
    private CounterOrderService counterOrderService;

    @GetMapping("/todo")
    public ResponseEntity<TodoDTO> getTodo() {
        return ResponseEntity.ok(counterOrderService.getTodo());
    }

    @GetMapping("/customers")
    public ResponseEntity<List<CustomerLookupDTO>> searchCustomers(@RequestParam(required = false) String keyword) {
        return ResponseEntity.ok(counterOrderService.searchCustomers(keyword));
    }
}
