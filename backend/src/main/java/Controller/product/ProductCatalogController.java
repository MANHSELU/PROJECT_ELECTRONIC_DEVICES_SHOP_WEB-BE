package Controller.product;

import DTO.ProductDetailDTO;
import DTO.ProductListItemDTO;
import DTO.ProductPageDTO;
import DTO.ProductSearchDTO;
import Interface.ProductCatalogService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

// API công khai: danh sách, chi tiết, sản phẩm nổi bật
@RestController
@RequestMapping("/api/products")
public class ProductCatalogController {
    private static final String ATTRIBUTE_PREFIX = "attr.";

    @Autowired
    private ProductCatalogService productCatalogService;

    @GetMapping
    public ResponseEntity<?> getProducts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer categoryId,
            @RequestParam(required = false) List<String> manufacturer,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            HttpServletRequest request) {
        ProductSearchDTO search = new ProductSearchDTO();
        search.setKeyword(keyword);
        search.setCategoryId(categoryId);
        if (manufacturer != null) {
            search.setManufacturers(manufacturer);
        }
        search.setMinPrice(minPrice);
        search.setMaxPrice(maxPrice);
        search.setInStock(inStock);
        search.setSort(sort);
        search.setPage(page);
        search.setSize(size);
        readAttributeFilters(request, search);

        ProductPageDTO result = productCatalogService.searchProducts(search);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/top")
    public ResponseEntity<?> getTopProducts() {
        List<ProductListItemDTO> result = productCatalogService.getTopProducts();
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getProductDetail(@PathVariable("id") int id) {
        ProductDetailDTO result = productCatalogService.getProductDetail(id);
        return ResponseEntity.ok(result);
    }

    // Đọc các tham số dạng attr.<tên>=<giá trị> từ query string
    private void readAttributeFilters(HttpServletRequest request, ProductSearchDTO search) {
        Map<String, String[]> parameters = request.getParameterMap();
        for (Map.Entry<String, String[]> entry : parameters.entrySet()) {
            String paramName = entry.getKey();
            if (!paramName.startsWith(ATTRIBUTE_PREFIX)) {
                continue;
            }
            String attributeName = paramName.substring(ATTRIBUTE_PREFIX.length());
            List<String> values = new ArrayList<>();
            for (String value : entry.getValue()) {
                values.add(value);
            }
            if (!attributeName.isEmpty() && !values.isEmpty()) {
                search.getAttributes().put(attributeName, values);
            }
        }
    }
}
