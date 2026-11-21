package Services.product;

import DTO.AttributeFilterDTO;
import DTO.CategoryFiltersDTO;
import DTO.FilterValueDTO;
import DTO.PriceRangeDTO;
import Interface.CategoryFilterService;
import Repository.product.ProductCatalogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CategoryFilterServiceImpl implements CategoryFilterService {
    @Autowired
    private ProductCatalogRepository productCatalogRepository;
    @Autowired
    private CategoryIdCollector categoryIdCollector;

    @Override
    @Transactional(readOnly = true)
    public CategoryFiltersDTO getFilters(int categoryId) {
        // Lấy danh mục và các danh mục con (404 nếu không có)
        List<Integer> categoryIds = categoryIdCollector.collectWithDescendants(categoryId);

        List<FilterValueDTO> manufacturers = getManufacturers(categoryIds);
        PriceRangeDTO priceRange = getPriceRange(categoryIds);
        List<AttributeFilterDTO> attributes = getAttributes(categoryIds);
        return new CategoryFiltersDTO(manufacturers, priceRange, attributes);
    }

    private List<FilterValueDTO> getManufacturers(List<Integer> categoryIds) {
        List<Object[]> rows = productCatalogRepository.countByManufacturer(categoryIds);
        List<FilterValueDTO> result = new ArrayList<>();
        for (Object[] row : rows) {
            result.add(new FilterValueDTO((String) row[0], ((Number) row[1]).longValue()));
        }
        return result;
    }

    private PriceRangeDTO getPriceRange(List<Integer> categoryIds) {
        List<Object[]> rows = productCatalogRepository.findPriceRange(categoryIds);
        if (rows.isEmpty()) {
            return new PriceRangeDTO(null, null);
        }
        Object[] row = rows.get(0);
        return new PriceRangeDTO((BigDecimal) row[0], (BigDecimal) row[1]);
    }

    private List<AttributeFilterDTO> getAttributes(List<Integer> categoryIds) {
        // Gom các giá trị theo tên thông số (dữ liệu đã sắp theo tên)
        List<Object[]> rows = productCatalogRepository.countByAttributeValue(categoryIds);
        Map<String, List<FilterValueDTO>> valuesByName = new LinkedHashMap<>();
        for (Object[] row : rows) {
            String name = (String) row[0];
            if (!valuesByName.containsKey(name)) {
                valuesByName.put(name, new ArrayList<FilterValueDTO>());
            }
            valuesByName.get(name).add(new FilterValueDTO((String) row[1], ((Number) row[2]).longValue()));
        }
        // Chỉ giữ thông số có ít nhất 2 giá trị khác nhau
        List<AttributeFilterDTO> result = new ArrayList<>();
        for (Map.Entry<String, List<FilterValueDTO>> entry : valuesByName.entrySet()) {
            if (entry.getValue().size() >= 2) {
                result.add(new AttributeFilterDTO(entry.getKey(), entry.getValue()));
            }
        }
        return result;
    }
}
