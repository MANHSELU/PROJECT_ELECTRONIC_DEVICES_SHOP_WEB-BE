package Api;

import Model.Category;
import Model.Products;
import Model.Users;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CatalogInputApiTest extends ApiTestBase {

    private Users admin;
    private Users sale;
    private Products cpu;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        Category category = createCategory("CPU", null);
        cpu = createProduct("Ryzen 5", "CPU-001", category, "100000", 10);
    }

    private String receiptLine(int quantity, String price) {
        return "{\"productId\":" + cpu.getProduct_id() + ",\"quantity\":" + quantity + ",\"purchasePrice\":" + price + "}";
    }

    private void rejectReceipt(String lines) throws Exception {
        post("/api/admin/stock-receipts", sale, "{\"lines\":[" + lines + "]}").andExpect(status().isBadRequest());
    }

    @Test
    void supplierPhoneMustBeValidWhenGiven() throws Exception {
        post("/api/admin/suppliers", sale, "{\"name\":\"NCC A\",\"phone\":\"abc\"}").andExpect(status().isBadRequest());
        post("/api/admin/suppliers", sale, "{\"name\":\"NCC B\",\"phone\":\"0911 111 111\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.phone").value("0911111111"));
        post("/api/admin/suppliers", sale, "{\"name\":\"NCC C\"}").andExpect(status().isCreated());
    }

    @Test
    void receiptLinesAreBounded() throws Exception {
        rejectReceipt(receiptLine(10001, "1000"));
        rejectReceipt(receiptLine(1, "1000000001"));
        rejectReceipt(receiptLine(1, "10.5"));
        String many = receiptLine(1, "1000");
        for (int i = 0; i < 100; i++) {
            many = many + "," + receiptLine(1, "1000");
        }
        rejectReceipt(many);
        post("/api/admin/stock-receipts", sale, "{\"lines\":[" + receiptLine(10000, "0") + "]}")
                .andExpect(status().isCreated());
    }

    @Test
    void stockAdjustCannotPassTheLimit() throws Exception {
        post("/api/admin/products/" + cpu.getProduct_id() + "/stock-adjust", admin,
                "{\"quantityChange\":99991,\"reason\":\"Kiem kho\"}")
                .andExpect(status().isBadRequest());
        assertEquals(10, stockOf(cpu));
        post("/api/admin/products/" + cpu.getProduct_id() + "/stock-adjust", admin,
                "{\"quantityChange\":1,\"reason\":\"" + "r".repeat(501) + "\"}")
                .andExpect(status().isBadRequest());
        assertEquals(10, stockOf(cpu));
    }

    @Test
    void voucherAmountsAreBounded() throws Exception {
        String start = "{\"code\":\"BIG1\",\"type\":\"FIXED\",";
        post("/api/admin/vouchers", admin, start + "\"value\":1000000001,\"minOrderAmount\":0}")
                .andExpect(status().isBadRequest());
        post("/api/admin/vouchers", admin, start + "\"value\":1000,\"minOrderAmount\":1000000001}")
                .andExpect(status().isBadRequest());
        post("/api/admin/vouchers", admin, start + "\"value\":1000,\"minOrderAmount\":0,\"usageLimit\":100001}")
                .andExpect(status().isBadRequest());
        post("/api/admin/vouchers", admin, "{\"code\":\"PCT\",\"type\":\"PERCENT\",\"value\":101,\"minOrderAmount\":0}")
                .andExpect(status().isBadRequest());
        post("/api/admin/vouchers", admin, start + "\"value\":1000,\"minOrderAmount\":0,\"usageLimit\":100000}")
                .andExpect(status().is2xxSuccessful());
    }
}
