package Controller.user;

import DTO.ActiveVoucherDTO;
import Interface.VoucherService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/vouchers")
public class ActiveVoucherController {
    @Autowired
    private VoucherService voucherService;

    @GetMapping("/active")
    public ResponseEntity<List<ActiveVoucherDTO>> getActiveVouchers() {
        return ResponseEntity.ok(voucherService.getActiveVouchers());
    }
}
