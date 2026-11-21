package Controller.user;

import DTO.VoucherValidateRequestDTO;
import DTO.VoucherValidateResultDTO;
import Interface.VoucherService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vouchers")
@PreAuthorize("hasRole('MEMBER')")
public class VoucherController {
    @Autowired
    private VoucherService voucherService;

    @PostMapping("/validate")
    public ResponseEntity<VoucherValidateResultDTO> validate(@RequestBody VoucherValidateRequestDTO request) {
        VoucherValidateResultDTO result = voucherService.validate(request.getCode(), request.getSubtotal());
        return ResponseEntity.ok(result);
    }
}
