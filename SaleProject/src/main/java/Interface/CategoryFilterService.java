package Interface;

import DTO.CategoryFiltersDTO;

public interface CategoryFilterService {
    CategoryFiltersDTO getFilters(int categoryId);
}
