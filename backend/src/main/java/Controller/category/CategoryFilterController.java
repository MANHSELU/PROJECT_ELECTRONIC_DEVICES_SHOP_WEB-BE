package Controller.category;

import DTO.CategoryFiltersDTO;
import Interface.CategoryFilterService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/categories")
public class CategoryFilterController {
    @Autowired
    private CategoryFilterService categoryFilterService;

    // Dữ liệu cho bộ lọc: hãng, khoảng giá, thông số
    @GetMapping("/{id}/filters")
    public ResponseEntity<?> getFilters(@PathVariable("id") int id) {
        CategoryFiltersDTO result = categoryFilterService.getFilters(id);
        return ResponseEntity.ok(result);
    }
}
