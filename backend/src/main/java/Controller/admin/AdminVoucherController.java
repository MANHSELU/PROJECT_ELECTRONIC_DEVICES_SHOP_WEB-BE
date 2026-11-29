package Controller.admin;

import DTO.VoucherDTO;
import DTO.VoucherPageDTO;
import DTO.VoucherRequestDTO;
import Interface.VoucherService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/vouchers")
public class AdminVoucherController {
    @Autowired
    private VoucherService voucherService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<VoucherPageDTO> getVouchers(@RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(voucherService.getVouchers(page, size));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<VoucherDTO> createVoucher(@RequestBody VoucherRequestDTO request) {
        return ResponseEntity.status(201).body(voucherService.createVoucher(request));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<VoucherDTO> updateVoucher(@PathVariable int id, @RequestBody VoucherRequestDTO request) {
        return ResponseEntity.ok(voucherService.updateVoucher(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteVoucher(@PathVariable int id) {
        voucherService.deleteVoucher(id);
        return ResponseEntity.noContent().build();
    }
}
