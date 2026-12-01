package Controller.admin;

import DTO.ReceiptImportLineDTO;
import DTO.StockReceiptDTO;
import DTO.StockReceiptPageDTO;
import DTO.StockReceiptRequestDTO;
import Interface.ReceiptExcelService;
import Interface.StockReceiptService;
import Model.StockReceipt;
import Util.ExcelHelper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/stock-receipts")
public class AdminStockReceiptController {
    @Autowired
    private StockReceiptService stockReceiptService;
    @Autowired
    private ReceiptExcelService receiptExcelService;
    @Autowired
    private ExcelHelper excelHelper;

    @GetMapping("/import-template")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<byte[]> downloadImportTemplate() {
        byte[] content = receiptExcelService.buildTemplate();
        return excelHelper.buildDownload(content, "mau-nhap-dong-phieu-nhap.xlsx");
    }

    @PostMapping(value = "/import-lines", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> importLines(@RequestParam(value = "file", required = false) MultipartFile file) {
        List<ReceiptImportLineDTO> lines = receiptExcelService.parseLines(file);
        return ResponseEntity.ok(lines);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getReceipts(@RequestParam(required = false) StockReceipt.Status status,
                                         @RequestParam(required = false) Integer supplierId,
                                         @RequestParam(required = false)
                                         @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
                                         @RequestParam(required = false)
                                         @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
                                         @RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "20") int size) {
        StockReceiptPageDTO result = stockReceiptService.getReceipts(status, supplierId, fromDate, toDate, page, size);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getReceipt(@PathVariable int id) {
        return ResponseEntity.ok(stockReceiptService.getReceipt(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> createReceipt(Authentication authentication,
                                           @RequestBody StockReceiptRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        StockReceiptDTO created = stockReceiptService.createReceipt(request, email);
        return ResponseEntity.status(201).body(created);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> updateReceipt(@PathVariable int id, @RequestBody StockReceiptRequestDTO request) {
        return ResponseEntity.ok(stockReceiptService.updateReceipt(id, request));
    }

    @PostMapping("/{id}/complete")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> completeReceipt(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(stockReceiptService.completeReceipt(id, email));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> cancelReceipt(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        boolean isAdmin = hasAdminRole(authentication);
        return ResponseEntity.ok(stockReceiptService.cancelReceipt(id, email, isAdmin));
    }

    private boolean hasAdminRole(Authentication authentication) {
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            if ("ROLE_ADMIN".equals(authority.getAuthority())) {
                return true;
            }
        }
        return false;
    }
}
