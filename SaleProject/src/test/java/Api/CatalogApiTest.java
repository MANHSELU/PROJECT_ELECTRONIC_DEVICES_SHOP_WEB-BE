package Api;

import Model.Category;
import Model.Products;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Test API danh sách / chi tiết / bộ lọc sản phẩm (công khai, không cần đăng nhập)
class CatalogApiTest extends ApiTestBase {

    private Category mcu;
    private Category esp;
    private Category sensor;
    private Products esp32;
    private Products arduino;
    private Products resistor;
    private Products hidden;

    // Dữ liệu: danh mục MCU (con: ESP), Cảm biến; 4 sản phẩm
    @BeforeEach
    void setUpData() {
        mcu = createCategory("MCU", null);
        esp = createCategory("ESP", mcu);
        sensor = createCategory("Sensor", null);

        esp32 = createProduct("ESP32 DevKit", "ESP-001", esp, "150000", 20);
        esp32.setManufacturer("Espressif");
        esp32.setCreated_at(LocalDateTime.now().minusDays(3));
        esp32.setSold_count(50);
        productRepository.save(esp32);
        addAttribute(esp32, "Voltage", "3.3V");
        addAttribute(esp32, "Package", "Module");

        arduino = createProduct("Arduino Uno", "ARD-001", mcu, "250000", 0);
        arduino.setManufacturer("Arduino");
        arduino.setCreated_at(LocalDateTime.now().minusDays(2));
        arduino.setSold_count(10);
        productRepository.save(arduino);
        addAttribute(arduino, "Voltage", "5V");
        addAttribute(arduino, "Package", "DIP");

        resistor = createProduct("Resistor 10K", "RES-010", sensor, "500", 1000);
        resistor.setManufacturer("Yageo");
        resistor.setCreated_at(LocalDateTime.now().minusDays(1));
        resistor.setSold_count(99);
        productRepository.save(resistor);
        addAttribute(resistor, "Voltage", "12V");

        hidden = createProduct("Hidden Item", "HID-001", sensor, "100", 5);
        hidden.setIs_active(false);
        productRepository.save(hidden);
    }

    // Mặc định: chỉ sản phẩm đang bán, sắp mới nhất trước, có thông tin phân trang
    @Test
    void listReturnsActiveProductsNewestFirst() throws Exception {
        get("/api/products", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(12))
                .andExpect(jsonPath("$.content[0].sku").value("RES-010"))
                .andExpect(jsonPath("$.content[2].sku").value("ESP-001"));
    }

    // Phân trang: size=2 cho 2 trang
    @Test
    void paginationSplitsPages() throws Exception {
        get("/api/products?size=2&page=0", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.totalPages").value(2));
        get("/api/products?size=2&page=1", null)
                .andExpect(jsonPath("$.content.length()").value(1));
    }

    // Tìm theo từ khóa: tên, SKU, hãng
    @Test
    void keywordSearchMatchesNameSkuAndManufacturer() throws Exception {
        get("/api/products?keyword=esp32", null).andExpect(jsonPath("$.totalElements").value(1));
        get("/api/products?keyword=ard-001", null).andExpect(jsonPath("$.totalElements").value(1));
        get("/api/products?keyword=yageo", null).andExpect(jsonPath("$.totalElements").value(1));
        get("/api/products?keyword=khongco", null).andExpect(jsonPath("$.totalElements").value(0));
    }

    // Lọc theo danh mục cha thì gồm cả sản phẩm của danh mục con
    @Test
    void categoryFilterIncludesDescendants() throws Exception {
        get("/api/products?categoryId=" + mcu.getCategory_id(), null)
                .andExpect(jsonPath("$.totalElements").value(2));
        get("/api/products?categoryId=" + esp.getCategory_id(), null)
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    // Lọc nhiều hãng: các hãng là OR
    @Test
    void manufacturerFilterUsesOr() throws Exception {
        get("/api/products?manufacturer=Espressif&manufacturer=Arduino", null)
                .andExpect(jsonPath("$.totalElements").value(2));
        get("/api/products?manufacturer=Espressif", null)
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    // Lọc thuộc tính: cùng tên là OR
    @Test
    void attributeValuesOfSameNameUseOr() throws Exception {
        get("/api/products?attr.Voltage=3.3V&attr.Voltage=5V", null)
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    // Lọc thuộc tính: khác tên là AND
    @Test
    void attributesOfDifferentNamesUseAnd() throws Exception {
        get("/api/products?attr.Voltage=3.3V&attr.Package=Module", null)
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].sku").value("ESP-001"));
        get("/api/products?attr.Voltage=3.3V&attr.Package=DIP", null)
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    // Lọc khoảng giá
    @Test
    void priceRangeFilter() throws Exception {
        get("/api/products?minPrice=1000&maxPrice=200000", null)
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].sku").value("ESP-001"));
        get("/api/products?minPrice=200000", null)
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    // inStock=true bỏ sản phẩm hết hàng
    @Test
    void inStockFilterHidesOutOfStock() throws Exception {
        get("/api/products?inStock=true", null)
                .andExpect(jsonPath("$.totalElements").value(2));
        get("/api/products?inStock=false", null)
                .andExpect(jsonPath("$.totalElements").value(3));
    }

    // Trạng thái tồn kho hiển thị đúng
    @Test
    void outOfStockProductShowsStockStatus() throws Exception {
        get("/api/products?keyword=ard-001", null)
                .andExpect(jsonPath("$.content[0].stockStatus").value("OUT_OF_STOCK"));
    }

    // Mọi giá trị sort hợp lệ đều trả 200
    @Test
    void everyValidSortReturns200() throws Exception {
        String[] sorts = {"newest", "price_asc", "price_desc", "name_asc", "name_desc", "best_selling"};
        for (String sort : sorts) {
            get("/api/products?sort=" + sort, null).andExpect(status().isOk());
        }
    }

    // Kiểm tra thứ tự của từng cách sắp xếp
    @Test
    void sortOrdersAreCorrect() throws Exception {
        get("/api/products?sort=price_asc", null)
                .andExpect(jsonPath("$.content[0].sku").value("RES-010"))
                .andExpect(jsonPath("$.content[2].sku").value("ARD-001"));
        get("/api/products?sort=price_desc", null)
                .andExpect(jsonPath("$.content[0].sku").value("ARD-001"));
        get("/api/products?sort=name_asc", null)
                .andExpect(jsonPath("$.content[0].sku").value("ARD-001"));
        get("/api/products?sort=name_desc", null)
                .andExpect(jsonPath("$.content[0].sku").value("RES-010"));
        get("/api/products?sort=best_selling", null)
                .andExpect(jsonPath("$.content[0].sku").value("RES-010"))
                .andExpect(jsonPath("$.content[1].sku").value("ESP-001"));
    }

    // sort không hợp lệ -> 400
    @Test
    void invalidSortReturns400() throws Exception {
        get("/api/products?sort=abc", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(5002));
    }

    // size sai (0, 49) hoặc page âm -> 400
    @Test
    void invalidPageAndSizeReturn400() throws Exception {
        get("/api/products?size=0", null).andExpect(status().isBadRequest());
        get("/api/products?size=49", null).andExpect(status().isBadRequest());
        get("/api/products?page=-1", null).andExpect(status().isBadRequest());
        get("/api/products?size=48", null).andExpect(status().isOk());
    }

    // Chi tiết sản phẩm: có thông số, đường dẫn danh mục
    @Test
    void detailReturnsAttributesAndBreadcrumb() throws Exception {
        get("/api/products/" + esp32.getProduct_id(), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sku").value("ESP-001"))
                .andExpect(jsonPath("$.attributes.length()").value(2))
                .andExpect(jsonPath("$.breadcrumb.length()").value(2));
    }

    // Chi tiết có bảng giá theo bậc
    @Test
    void detailReturnsPriceTiers() throws Exception {
        addPriceTier(esp32, 10, "140000");
        get("/api/products/" + esp32.getProduct_id(), null)
                .andExpect(jsonPath("$.priceTiers.length()").value(1))
                .andExpect(jsonPath("$.priceTiers[0].minQty").value(10));
    }

    // Sản phẩm bị ẩn hoặc không tồn tại -> 404
    @Test
    void detailOfHiddenOrMissingProductReturns404() throws Exception {
        get("/api/products/" + hidden.getProduct_id(), null).andExpect(status().isNotFound());
        get("/api/products/99999", null).andExpect(status().isNotFound());
    }

    // Sản phẩm nổi bật: bán chạy nhất trước, không có sản phẩm ẩn
    @Test
    void topProductsAreBestSellingFirst() throws Exception {
        get("/api/products/top", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].sku").value("RES-010"));
    }

    // Cây danh mục công khai
    @Test
    void categoryTreeIsPublic() throws Exception {
        get("/api/categories", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    // Bộ lọc của danh mục: hãng, khoảng giá, thuộc tính (tính cả danh mục con)
    @Test
    void filtersEndpointReturnsManufacturersPriceRangeAndAttributes() throws Exception {
        get("/api/categories/" + mcu.getCategory_id() + "/filters", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.manufacturers.length()").value(2))
                .andExpect(jsonPath("$.priceRange.min").value(150000))
                .andExpect(jsonPath("$.priceRange.max").value(250000))
                .andExpect(jsonPath("$.attributes.length()").value(2));
    }

    // Bộ lọc của danh mục không tồn tại -> 404
    @Test
    void filtersOfMissingCategoryReturn404() throws Exception {
        get("/api/categories/99999/filters", null).andExpect(status().isNotFound());
    }
}
