package Api;

import Model.Category;
import Model.Products;
import Model.Users;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SettingsApiTest extends ApiTestBase {

    private Users member;
    private Users admin;
    private Products product;

    @BeforeEach
    void setUpData() {
        member = createMember("member@test.com");
        admin = createAdmin("admin@test.com");
        Category category = createCategory("MCU", null);
        product = createProduct("ESP32", "ESP-001", category, "100000", 50);
    }

    @Test
    void adminGetsDefaultSettings() throws Exception {
        get("/api/admin/settings", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shippingFee").value(30000))
                .andExpect(jsonPath("$.freeShipThreshold").value(500000))
                .andExpect(jsonPath("$.lowStockThreshold").value(10))
                .andExpect(jsonPath("$.bank.name").value("VCB"));
    }

    @Test
    void adminCanUpdateSettingsPartially() throws Exception {
        patch("/api/admin/settings", admin,
                "{\"shippingFee\":15000,\"bank\":{\"name\":\"ACB\",\"account\":\"999\",\"owner\":\"SHOP\"}}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shippingFee").value(15000))
                .andExpect(jsonPath("$.freeShipThreshold").value(500000))
                .andExpect(jsonPath("$.bank.name").value("ACB"))
                .andExpect(jsonPath("$.bank.account").value("999"));
        get("/api/admin/settings", admin).andExpect(jsonPath("$.shippingFee").value(15000));
    }

    @Test
    void negativeSettingsAreRejected() throws Exception {
        patch("/api/admin/settings", admin, "{\"shippingFee\":-1}").andExpect(status().isBadRequest());
        patch("/api/admin/settings", admin, "{\"freeShipThreshold\":-5}").andExpect(status().isBadRequest());
        patch("/api/admin/settings", admin, "{\"lowStockThreshold\":-1}").andExpect(status().isBadRequest());
    }

    @Test
    void memberCannotUpdateSettings() throws Exception {
        patch("/api/admin/settings", member, "{\"shippingFee\":1}").andExpect(status().isForbidden());
    }

    @Test
    void publicSettingsNeedNoLoginAndHideBank() throws Exception {
        get("/api/settings/public", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shippingFee").value(30000))
                .andExpect(jsonPath("$.freeShipThreshold").value(500000))
                .andExpect(jsonPath("$.lowStockThreshold").value(10))
                .andExpect(jsonPath("$.bank").doesNotExist());
    }

    @Test
    void publicSettingsFollowUpdates() throws Exception {
        patch("/api/admin/settings", admin, "{\"shippingFee\":20000,\"freeShipThreshold\":100000}");
        get("/api/settings/public", null)
                .andExpect(jsonPath("$.shippingFee").value(20000))
                .andExpect(jsonPath("$.freeShipThreshold").value(100000));
    }

    @Test
    void orderShippingFeeFollowsDatabaseSetting() throws Exception {
        patch("/api/admin/settings", admin, "{\"shippingFee\":15000}");
        addToCart(member, product, 1);
        post("/api/orders", member, orderJson(null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.shippingFee").value(15000))
                .andExpect(jsonPath("$.totalPrice").value(115000));
    }

    @Test
    void orderFreeShipThresholdFollowsDatabaseSetting() throws Exception {
        patch("/api/admin/settings", admin, "{\"freeShipThreshold\":100000}");
        addToCart(member, product, 1);
        post("/api/orders", member, orderJson(null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.shippingFee").value(0))
                .andExpect(jsonPath("$.totalPrice").value(100000));
    }

    @Test
    void paymentInfoUsesBankSettings() throws Exception {
        patch("/api/admin/settings", admin,
                "{\"bank\":{\"name\":\"ACB\",\"account\":\"555\",\"owner\":\"SHOP A\"}}");
        addToCart(member, product, 1);
        String json = "{\"receiverName\":\"An Nam\",\"receiverPhone\":\"0912345678\","
                + "\"shippingAddress\":\"12 Pho Hue, Hanoi\",\"paymentMethod\":\"BANK_TRANSFER\"}";
        post("/api/orders", member, json).andExpect(status().isCreated());
        get("/api/orders/1/payment-info", member)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bankName").value("ACB"))
                .andExpect(jsonPath("$.accountNumber").value("555"))
                .andExpect(jsonPath("$.accountOwner").value("SHOP A"));
    }
}
