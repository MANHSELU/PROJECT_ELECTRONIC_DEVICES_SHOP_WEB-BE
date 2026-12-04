package Api;

import Model.Users;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AccountInputApiTest extends ApiTestBase {

    private Users admin;
    private Users sale;
    private Users member;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        member = createMember("member@test.com");
    }

    @Test
    void shiftMoneyIsBounded() throws Exception {
        post("/api/admin/shifts/open", sale, "{\"openingCash\":1000000001}").andExpect(status().isBadRequest());
        post("/api/admin/shifts/open", sale, "{\"openingCash\":10.5}").andExpect(status().isBadRequest());
        post("/api/admin/shifts/open", sale, "{\"openingCash\":0}").andExpect(status().isCreated());
        post("/api/admin/shifts/current/close", sale, "{\"countedCash\":10000000001,\"note\":\"x\"}")
                .andExpect(status().isBadRequest());
        post("/api/admin/shifts/current/close", sale, "{\"countedCash\":0,\"note\":\"" + "n".repeat(1001) + "\"}")
                .andExpect(status().isBadRequest());
        post("/api/admin/shifts/current/close", sale, "{\"countedCash\":2000000000,\"note\":\"Ca lon\"}")
                .andExpect(status().isOk());
    }

    @Test
    void settingsAreBounded() throws Exception {
        patch("/api/admin/settings", admin, "{\"shippingFee\":10000001}").andExpect(status().isBadRequest());
        patch("/api/admin/settings", admin, "{\"freeShipThreshold\":1000000001}").andExpect(status().isBadRequest());
        patch("/api/admin/settings", admin, "{\"lowStockThreshold\":1001}").andExpect(status().isBadRequest());
        patch("/api/admin/settings", admin, "{\"bank\":{\"account\":\"12ab\"}}").andExpect(status().isBadRequest());
        patch("/api/admin/settings", admin, "{\"bank\":{\"account\":\"\"}}").andExpect(status().isOk());
    }

    @Test
    void profileNeedsNameAndValidPhone() throws Exception {
        patch("/api/updateProfile", member, "{\"userName\":\"A\",\"phone\":\"0911111111\"}").andExpect(status().isBadRequest());
        patch("/api/updateProfile", member, "{\"userName\":\"An\",\"phone\":\"123\"}").andExpect(status().isBadRequest());
        patch("/api/updateProfile", member, "{\"userName\":\"An\",\"phone\":\"\"}").andExpect(status().isOk());
    }

    @Test
    void accountsNeedSensibleNameAndEmail() throws Exception {
        String longEmail = "a".repeat(95) + "@test.com";
        post("/api/admin/staff", admin, "{\"name\":\"A\",\"email\":\"new@test.com\",\"role\":\"SALE\",\"password\":\"Test@1234\"}")
                .andExpect(status().isBadRequest());
        post("/api/admin/staff", admin, "{\"name\":\"An\",\"email\":\"" + longEmail + "\",\"role\":\"SALE\",\"password\":\"Test@1234\"}")
                .andExpect(status().isBadRequest());
        post("/api/register", null, "{\"username\":\"A\",\"email\":\"b@test.com\",\"password\":\"Test@1234\",\"confirmPassword\":\"Test@1234\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void addressNeedsFullLine() throws Exception {
        post("/api/addresses", member, "{\"receiverName\":\"An\",\"phone\":\"0911111111\",\"addressLine\":\"abc\"}")
                .andExpect(status().isBadRequest());
        post("/api/orders", member, "{\"receiverName\":\"An\",\"receiverPhone\":\"0911111111\",\"shippingAddress\":\"abc\",\"paymentMethod\":\"COD\"}")
                .andExpect(status().isBadRequest())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.code").value(31000));
    }
}
