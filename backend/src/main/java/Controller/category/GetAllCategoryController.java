package Controller.category;

import DTO.CategoryDTO;
import Services.product.CategoryServiceImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class GetAllCategoryController {
    @Autowired
    private CategoryServiceImpl categoryServiceImpl;

    // Trả về cây danh mục (có danh mục con)
    @GetMapping("/categories")
    public ResponseEntity<?> getCategoryTree() {
        List<CategoryDTO> tree = categoryServiceImpl.getCategoryTree();
        return ResponseEntity.ok(tree);
    }
}
