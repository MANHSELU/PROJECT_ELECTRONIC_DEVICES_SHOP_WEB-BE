package Controller.admin;

import DTO.ProcurementDTO;
import DTO.ProcurementPageDTO;
import DTO.ProcurementUpdateDTO;
import Interface.ProcurementService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/procurements")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminProcurementController {
    @Autowired
    private ProcurementService procurementService;

    @GetMapping
    public ResponseEntity<ProcurementPageDTO> getProcurements(@RequestParam(required = false) String status,
                                                              @RequestParam(required = false) Integer supplierId,
                                                              @RequestParam(required = false) Integer orderId,
                                                              @RequestParam(defaultValue = "0") int page,
                                                              @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(procurementService.listProcurements(status, supplierId, orderId, page, size));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ProcurementDTO> updateProcurement(Authentication authentication, @PathVariable int id,
                                                            @RequestBody ProcurementUpdateDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(procurementService.updateProcurement(id, request, email));
    }

    @PostMapping("/{id}/arrive")
    public ResponseEntity<ProcurementDTO> arrive(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(procurementService.arrive(id, email));
    }
}
