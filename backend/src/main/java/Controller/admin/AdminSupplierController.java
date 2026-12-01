package Controller.admin;

import DTO.ExcelImportResultDTO;
import DTO.SupplierDTO;
import DTO.SupplierRequestDTO;
import Interface.SupplierExcelService;
import Interface.SupplierService;
import Util.ExcelHelper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/admin/suppliers")
public class AdminSupplierController {
    @Autowired
    private SupplierService supplierService;
    @Autowired
    private SupplierExcelService supplierExcelService;
    @Autowired
    private ExcelHelper excelHelper;

    @GetMapping("/import-template")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<byte[]> downloadImportTemplate() {
        byte[] content = supplierExcelService.buildTemplate();
        return excelHelper.buildDownload(content, "mau-nhap-nha-cung-cap.xlsx");
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> importSuppliers(@RequestParam(value = "file", required = false) MultipartFile file) {
        ExcelImportResultDTO result = supplierExcelService.importSuppliers(file);
        return ResponseEntity.ok(result);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getSuppliers(@RequestParam(required = false) String keyword,
                                          @RequestParam(defaultValue = "false") boolean activeOnly) {
        List<SupplierDTO> result = supplierService.getSuppliers(keyword, activeOnly);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getSupplier(@PathVariable int id) {
        return ResponseEntity.ok(supplierService.getSupplier(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> createSupplier(@RequestBody SupplierRequestDTO request) {
        SupplierDTO created = supplierService.createSupplier(request);
        return ResponseEntity.status(201).body(created);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> updateSupplier(@PathVariable int id, @RequestBody SupplierRequestDTO request) {
        return ResponseEntity.ok(supplierService.updateSupplier(id, request));
    }
}
