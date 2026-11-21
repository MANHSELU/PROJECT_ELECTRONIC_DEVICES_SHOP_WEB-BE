package Controller.admin;

import DTO.AdminProductDTO;
import DTO.AdminProductPageDTO;
import DTO.AdminProductRequestDTO;
import Interface.AdminProductService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {
    @Autowired
    private AdminProductService adminProductService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getProducts(@RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "12") int size,
                                         @RequestParam(required = false) String keyword,
                                         @RequestParam(required = false) Integer categoryId) {
        AdminProductPageDTO result = adminProductService.getProducts(page, size, keyword, categoryId);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getProductDetail(@PathVariable int id) {
        return ResponseEntity.ok(adminProductService.getProductDetail(id));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createProduct(@RequestPart("data") AdminProductRequestDTO data,
                                           @RequestPart(value = "images", required = false) MultipartFile[] images) {
        AdminProductDTO created = adminProductService.createProduct(data, images);
        return ResponseEntity.status(201).body(created);
    }

    @PatchMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateProduct(@PathVariable int id,
                                           @RequestPart("data") AdminProductRequestDTO data,
                                           @RequestPart(value = "images", required = false) MultipartFile[] images) {
        AdminProductDTO updated = adminProductService.updateProduct(id, data, images);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> hideProduct(@PathVariable int id) {
        adminProductService.hideProduct(id);
        return ResponseEntity.ok(Map.of("message", "Đã ẩn sản phẩm"));
    }

    @DeleteMapping("/{id}/images/{imageId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteImage(@PathVariable int id, @PathVariable int imageId) {
        adminProductService.deleteImage(id, imageId);
        return ResponseEntity.ok(Map.of("message", "Đã xóa ảnh"));
    }
}
