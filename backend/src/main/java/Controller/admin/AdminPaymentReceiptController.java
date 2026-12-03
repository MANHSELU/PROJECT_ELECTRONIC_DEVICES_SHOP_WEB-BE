package Controller.admin;

import DTO.CancelReceiptDTO;
import DTO.PaymentReceiptDTO;
import DTO.PaymentReceiptPageDTO;
import DTO.ReceiptRequestDTO;
import Interface.PaymentReceiptService;
import Model.PaymentReceipt;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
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

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('ADMIN','SALE')")
public class AdminPaymentReceiptController {
    @Autowired
    private PaymentReceiptService paymentReceiptService;

    @GetMapping("/orders/{id}/receipts")
    public ResponseEntity<List<PaymentReceiptDTO>> getOrderReceipts(@PathVariable int id) {
        return ResponseEntity.ok(paymentReceiptService.getOrderReceipts(id));
    }

    @PostMapping("/orders/{id}/receipts")
    @PreAuthorize("hasRole('SALE')")
    public ResponseEntity<PaymentReceiptDTO> createReceipt(Authentication authentication, @PathVariable int id,
                                                           @RequestBody(required = false) ReceiptRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.status(201).body(paymentReceiptService.createReceipt(id, request, email));
    }

    @GetMapping("/receipts")
    public ResponseEntity<PaymentReceiptPageDTO> searchReceipts(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) PaymentReceipt.Method method,
            @RequestParam(required = false) PaymentReceipt.Type type,
            @RequestParam(required = false) Integer staffId,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        PaymentReceiptPageDTO result = paymentReceiptService.searchReceipts(from, to, method, type, staffId,
                keyword, page, size);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/receipts/{id}")
    public ResponseEntity<PaymentReceiptDTO> getReceipt(@PathVariable int id) {
        return ResponseEntity.ok(paymentReceiptService.getReceipt(id));
    }

    @PostMapping("/receipts/{id}/cancel")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PaymentReceiptDTO> cancelReceipt(Authentication authentication, @PathVariable int id,
                                                           @RequestBody(required = false) CancelReceiptDTO request) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(paymentReceiptService.cancelReceipt(id, request, email));
    }
}
