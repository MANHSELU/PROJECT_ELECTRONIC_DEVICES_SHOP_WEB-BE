package Mapper;

import DTO.CategoryDTO;
import Model.Category;
import org.springframework.stereotype.Component;

@Component
public class CategoryMapper {
    // Chuyển một Category sang DTO (chưa có danh mục con)
    public CategoryDTO toCategoryDTO(Category category) {
        CategoryDTO dto = new CategoryDTO(
                category.getCategory_id(),
                category.getCategory_name(),
                category.getSlug()
        );
        dto.setBuildSlot(category.getBuildSlot());
        return dto;
    }
}
