package Services.product;

import DTO.AdminProductRequestDTO;
import Exceptions.AppException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AdminProductValidatorTest {

    private final AdminProductValidator validator = new AdminProductValidator();

    private AdminProductRequestDTO withPrice(String price) {
        AdminProductRequestDTO data = new AdminProductRequestDTO();
        data.setPrice(new BigDecimal(price));
        return data;
    }

    @Test
    void priceAndStockHaveUpperBounds() {
        assertDoesNotThrow(() -> validator.validateSentFields(withPrice("1000000000")));
        assertThrows(AppException.class, () -> validator.validateSentFields(withPrice("1000000001")));
        assertThrows(AppException.class, () -> validator.validateSentFields(withPrice("0")));
        assertThrows(AppException.class, () -> validator.validateSentFields(withPrice("10.5")));

        AdminProductRequestDTO stock = new AdminProductRequestDTO();
        stock.setQuantity(100000);
        assertDoesNotThrow(() -> validator.validateSentFields(stock));
        stock.setQuantity(100001);
        assertThrows(AppException.class, () -> validator.validateSentFields(stock));
    }

    @Test
    void textFieldsFollowColumnLengths() {
        AdminProductRequestDTO data = new AdminProductRequestDTO();
        data.setManufacturer("m".repeat(101));
        assertThrows(AppException.class, () -> validator.validateSentFields(data));
        data.setManufacturer(null);
        data.setDescription("d".repeat(256));
        assertThrows(AppException.class, () -> validator.validateSentFields(data));
        data.setDescription("d".repeat(255));
        assertDoesNotThrow(() -> validator.validateSentFields(data));
    }
}
