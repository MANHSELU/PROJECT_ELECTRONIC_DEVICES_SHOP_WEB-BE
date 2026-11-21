package Interface;

import DTO.CategoryDTO;
import DTO.CategoryRequestDTO;

import java.util.List;

public interface CategoryService {
    List<CategoryDTO> getCategoryTree();

    CategoryDTO createCategory(CategoryRequestDTO request);

    CategoryDTO updateCategory(int id, CategoryRequestDTO request);

    void deleteCategory(int id);
}
