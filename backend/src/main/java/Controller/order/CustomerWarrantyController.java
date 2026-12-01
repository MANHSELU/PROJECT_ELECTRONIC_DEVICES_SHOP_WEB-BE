package Controller.order;

import DTO.CustomerWarrantyDTO;
import Interface.WarrantyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@PreAuthorize("hasRole('MEMBER')")
public class CustomerWarrantyController {
    @Autowired
    private WarrantyService warrantyService;

    @GetMapping("/api/orders/{id}/warranties")
    public ResponseEntity<List<CustomerWarrantyDTO>> getWarrantiesOfMyOrder(Authentication authentication,
                                                                            @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(warrantyService.listTicketsOfMyOrder(email, id));
    }
}
