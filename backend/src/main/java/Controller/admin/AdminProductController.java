package Controller.admin;

import DTO.AdminProductDTO;
import DTO.AdminProductPageDTO;
import DTO.AdminProductRequestDTO;
import DTO.ExcelImportResultDTO;
import DTO.StockAdjustDTO;
import DTO.StockMovementDTO;
import DTO.StockMovementPageDTO;
import Interface.AdminProductService;
import Interface.ProductExcelService;
import Interface.StockLedgerService;
import Util.ExcelHelper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {
    @Autowired
    private AdminProductService adminProductService;
    @Autowired
    private StockLedgerService stockLedgerService;
    @Autowired
    private ProductExcelService productExcelService;
    @Autowired
    private ExcelHelper excelHelper;

    @GetMapping("/import-template")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<byte[]> downloadImportTemplate() {
        byte[] content = productExcelService.buildTemplate();
        return excelHelper.buildDownload(content, "mau-nhap-san-pham.xlsx");
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> importProducts(@RequestParam(value = "file", required = false) MultipartFile file) {
        ExcelImportResultDTO result = productExcelService.importProducts(file);
        return ResponseEntity.ok(result);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getProducts(@RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "12") int size,
                                         @RequestParam(required = false) String keyword,
                                         @RequestParam(required = false) Integer categoryId) {
        AdminProductPageDTO result = adminProductService.getProducts(page, size, keyword, categoryId);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getProductDetail(@PathVariable int id) {
        return ResponseEntity.ok(adminProductService.getProductDetail(id));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createProduct(Authentication authentication,
                                           @RequestPart("data") AdminProductRequestDTO data,
                                           @RequestPart(value = "images", required = false) MultipartFile[] images) {
        String email = (String) authentication.getPrincipal();
        AdminProductDTO created = adminProductService.createProduct(data, images, email);
        return ResponseEntity.status(201).body(created);
    }

    @PatchMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> updateProduct(Authentication authentication,
                                           @PathVariable int id,
                                           @RequestPart("data") AdminProductRequestDTO data,
                                           @RequestPart(value = "images", required = false) MultipartFile[] images) {
        boolean isAdmin = hasAdminRole(authentication);
        AdminProductDTO updated = adminProductService.updateProduct(id, data, images, isAdmin);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> hideProduct(@PathVariable int id) {
        adminProductService.hideProduct(id);
        return ResponseEntity.ok(Map.of("message", "Đã ẩn sản phẩm"));
    }

    @DeleteMapping("/{id}/images/{imageId}")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> deleteImage(@PathVariable int id, @PathVariable int imageId) {
        adminProductService.deleteImage(id, imageId);
        return ResponseEntity.ok(Map.of("message", "Đã xóa ảnh"));
    }

    @PostMapping("/{id}/stock-adjust")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> adjustStock(Authentication authentication, @PathVariable int id,
                                         @RequestBody StockAdjustDTO request) {
        String email = (String) authentication.getPrincipal();
        StockMovementDTO movement = adminProductService.adjustStock(id, request, email);
        return ResponseEntity.ok(movement);
    }

    @GetMapping("/{id}/stock-movements")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getStockMovements(@PathVariable int id,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "20") int size) {
        StockMovementPageDTO result = stockLedgerService.listMovements(id, page, size);
        return ResponseEntity.ok(result);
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
