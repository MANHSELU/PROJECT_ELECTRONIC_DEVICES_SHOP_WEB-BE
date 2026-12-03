package Controller.admin;

import DTO.WarrantyLookupLineDTO;
import DTO.WarrantyPageDTO;
import DTO.WarrantyRequestDTO;
import DTO.WarrantyStatusRequestDTO;
import DTO.WarrantyTicketDTO;
import Interface.WarrantyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/warranties")
@PreAuthorize("hasAnyRole('ADMIN','SALE','TECHNICIAN')")
public class AdminWarrantyController {
    @Autowired
    private WarrantyService warrantyService;

    @GetMapping("/lookup")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<List<WarrantyLookupLineDTO>> lookup(@RequestParam(required = false) String keyword) {
        return ResponseEntity.ok(warrantyService.lookup(keyword));
    }

    @GetMapping
    public ResponseEntity<WarrantyPageDTO> getTickets(@RequestParam(required = false) String status,
                                                      @RequestParam(required = false) String keyword,
                                                      @RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(warrantyService.listTickets(status, keyword, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<WarrantyTicketDTO> getTicket(@PathVariable int id) {
        return ResponseEntity.ok(warrantyService.getTicket(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<WarrantyTicketDTO> createTicket(Authentication authentication,
                                                          @RequestBody WarrantyRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.status(201).body(warrantyService.createTicket(email, request));
    }

    @PostMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('SALE','TECHNICIAN')")
    public ResponseEntity<WarrantyTicketDTO> changeStatus(Authentication authentication, @PathVariable int id,
                                                          @RequestBody WarrantyStatusRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(warrantyService.changeStatus(id, email, request));
    }
}
