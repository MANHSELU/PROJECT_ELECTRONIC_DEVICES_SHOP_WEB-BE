package Controller.admin;

import DTO.CategoryDTO;
import DTO.CategoryRequestDTO;
import Services.product.CategoryServiceImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/categories")
public class AdminCategoryController {
    @Autowired
    private CategoryServiceImpl categoryServiceImpl;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createCategory(@RequestBody CategoryRequestDTO request) {
        CategoryDTO created = categoryServiceImpl.createCategory(request);
        return ResponseEntity.status(201).body(created);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateCategory(@PathVariable int id, @RequestBody CategoryRequestDTO request) {
        CategoryDTO updated = categoryServiceImpl.updateCategory(id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteCategory(@PathVariable int id) {
        categoryServiceImpl.deleteCategory(id);
        return ResponseEntity.ok(Map.of("message", "Đã xóa danh mục"));
    }
}
