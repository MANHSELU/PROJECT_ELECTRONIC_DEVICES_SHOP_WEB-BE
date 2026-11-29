package Api;

import Model.Category;
import Model.Products;
import Model.StockMovement;
import Model.Users;
import Repository.product.StockMovementRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class RolePermissionApiTest extends ApiTestBase {

    @Autowired
    private StockMovementRepository stockMovementRepository;

    private Users admin;
    private Users sale;
    private Users tech;
    private Users member;
    private Category category;
    private Products product;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        tech = createUser("tech@test.com", Users.Role.TECHNICIAN);
        member = createMember("member@test.com");
        category = createCategory("CPU", null);
        product = createProduct("Ryzen 5", "CPU-001", category, "100000", 10);
    }

    private void expectForbidden(ResultActions result) throws Exception {
        assertEquals(403, result.andReturn().getResponse().getStatus(),
                result.andReturn().getRequest().getMethod() + " " + result.andReturn().getRequest().getRequestURI());
    }

    private void expectAllowed(ResultActions result) throws Exception {
        int code = result.andReturn().getResponse().getStatus();
        String label = result.andReturn().getRequest().getMethod() + " " + result.andReturn().getRequest().getRequestURI();
        assertNotEquals(403, code, label);
        assertNotEquals(401, code, label);
    }

    private ResultActions sendProduct(String url, boolean isCreate, Users user, String dataJson) throws Exception {
        MockMultipartHttpServletRequestBuilder builder = MockMvcRequestBuilders.multipart(url);
        if (!isCreate) {
            builder.with(request -> {
                request.setMethod("PATCH");
                return request;
            });
        }
        builder.file(new MockMultipartFile("data", "", "application/json", dataJson.getBytes()));
        if (isCreate) {
            builder.file(new MockMultipartFile("images", "a.png", "image/png", new byte[]{1, 2, 3}));
        }
        builder.cookie(tokenFor(user));
        return mockMvc.perform(builder);
    }

    private String productUrl() {
        return "/api/admin/products/" + product.getProduct_id();
    }

    private String newProductJson(String sku) {
        return "{\"name\":\"New CPU\",\"sku\":\"" + sku + "\",\"price\":1000,\"quantity\":7,\"categoryId\":"
                + category.getCategory_id() + "}";
    }

    @Test
    void roleMatrixIsEnforced() throws Exception {
        expectAllowed(get("/api/admin/dashboard", admin));
        expectForbidden(get("/api/admin/dashboard", sale));
        expectForbidden(get("/api/admin/dashboard", tech));
        expectForbidden(get("/api/admin/dashboard", member));

        expectAllowed(get("/api/admin/settings", admin));
        expectForbidden(get("/api/admin/settings", sale));
        expectForbidden(patch("/api/admin/settings", sale, "{}"));
        expectForbidden(get("/api/admin/settings", tech));

        expectAllowed(get("/api/admin/vouchers", admin));
        expectAllowed(get("/api/admin/vouchers", sale));
        expectForbidden(get("/api/admin/vouchers", tech));
        expectForbidden(get("/api/admin/vouchers", member));
        expectForbidden(post("/api/admin/vouchers", sale, "{}"));
        expectForbidden(patch("/api/admin/vouchers/1", sale, "{}"));
        expectForbidden(delete("/api/admin/vouchers/1", sale));
        expectForbidden(post("/api/admin/vouchers", tech, "{}"));

        expectForbidden(post("/api/admin/categories", sale, "{\"name\":\"X\"}"));
        expectForbidden(patch("/api/admin/categories/" + category.getCategory_id(), sale, "{\"name\":\"X\"}"));
        expectForbidden(delete("/api/admin/categories/" + category.getCategory_id(), sale));
        expectForbidden(post("/api/admin/categories", tech, "{\"name\":\"X\"}"));

        expectAllowed(get("/api/admin/users", admin));
        expectForbidden(get("/api/admin/users", sale));
        expectForbidden(patch("/api/admin/users/" + member.getUser_id() + "/ban", sale, null));
        expectForbidden(patch("/api/admin/users/" + member.getUser_id() + "/unban", sale, null));
        expectForbidden(patch("/api/admin/users/" + member.getUser_id() + "/ban", tech, null));
        expectForbidden(post("/api/admin/staff", sale, "{}"));
        expectForbidden(post("/api/admin/staff", tech, "{}"));
        expectForbidden(patch("/api/admin/users/" + member.getUser_id() + "/role", sale, "{\"role\":\"SALE\"}"));

        expectAllowed(get("/api/admin/orders", admin));
        expectAllowed(get("/api/admin/orders", sale));
        expectAllowed(get("/api/admin/orders/999", sale));
        expectAllowed(patch("/api/admin/orders/999/status", sale, "{\"status\":\"READY\"}"));
        expectAllowed(patch("/api/admin/orders/999/payment", sale, "{\"paymentStatus\":\"PAID\"}"));
        expectForbidden(get("/api/admin/orders", tech));
        expectForbidden(patch("/api/admin/orders/999/status", tech, "{\"status\":\"READY\"}"));
        expectForbidden(get("/api/admin/orders", member));

        expectAllowed(get("/api/admin/conversations", sale));
        expectAllowed(get("/api/admin/messages/unread-count", sale));
        expectForbidden(get("/api/admin/conversations", tech));
        expectForbidden(get("/api/admin/messages/unread-count", tech));

        expectAllowed(get("/api/admin/reviews", sale));
        expectAllowed(delete("/api/admin/reviews/999", sale));
        expectForbidden(get("/api/admin/reviews", tech));

        expectAllowed(get("/api/admin/products", sale));
        expectAllowed(get(productUrl(), sale));
        expectAllowed(sendProduct(productUrl(), false, sale, "{\"description\":\"Mo ta moi\"}"));
        expectForbidden(get("/api/admin/products", tech));
        expectForbidden(get(productUrl(), tech));
        expectForbidden(sendProduct(productUrl(), false, tech, "{\"description\":\"X\"}"));
        expectForbidden(sendProduct("/api/admin/products", true, sale, newProductJson("NEW-1")));
        expectForbidden(sendProduct("/api/admin/products", true, tech, newProductJson("NEW-2")));
        expectForbidden(delete(productUrl(), sale));

        expectAllowed(post(productUrl() + "/stock-adjust", sale, "{\"quantityChange\":1,\"reason\":\"Kiem kho\"}"));
        expectAllowed(get(productUrl() + "/stock-movements", sale));
        expectForbidden(post(productUrl() + "/stock-adjust", tech, "{\"quantityChange\":1,\"reason\":\"X\"}"));
        expectForbidden(get(productUrl() + "/stock-movements", tech));
        expectForbidden(post(productUrl() + "/stock-adjust", member, "{\"quantityChange\":1,\"reason\":\"X\"}"));

        get("/api/profile", sale).andExpect(status().isOk()).andExpect(jsonPath("$.role").value("SALE"));
        get("/api/profile", tech).andExpect(status().isOk()).andExpect(jsonPath("$.role").value("TECHNICIAN"));
        get("/api/profile", admin).andExpect(status().isOk());
        get("/api/profile", member).andExpect(status().isOk());
        expectAllowed(patch("/api/updateProfile", tech, "{\"userName\":\"Tho\",\"phone\":\"0911111111\",\"address\":\"HN\"}"));
        expectAllowed(get("/api/notifications", sale));
        expectAllowed(get("/api/notifications", tech));
    }

    @Test
    void staffCanChangeOwnPassword() throws Exception {
        String json = "{\"oldPassword\":\"" + PASSWORD + "\",\"newPassword\":\"New@12345\",\"newPasswordConfirm\":\"New@12345\"}";
        patch("/api/changePass", sale, json).andExpect(status().isNoContent());
        patch("/api/changePass", tech, json).andExpect(status().isNoContent());
    }

    @Test
    void adminCreatesStaff() throws Exception {
        String json = "{\"name\":\"Nhan Vien\",\"email\":\"newsale@test.com\",\"password\":\"Sale@1234\",\"role\":\"SALE\"}";
        post("/api/admin/staff", admin, json)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("newsale@test.com"))
                .andExpect(jsonPath("$.role").value("SALE"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
        Users created = userRepository.findByEmail("newsale@test.com");
        assertNotNull(created);
        assertTrue(created.isIs_account_enabled());
        assertTrue(passwordEncoder.matches("Sale@1234", created.getPassword()));
        post("/api/login", null, "{\"email\":\"newsale@test.com\",\"password\":\"Sale@1234\"}")
                .andExpect(status().isOk());

        post("/api/admin/staff", admin, json).andExpect(status().isConflict());

        String tech2 = "{\"name\":\"Tho\",\"email\":\"tech2@test.com\",\"password\":\"Tech@1234\",\"role\":\"TECHNICIAN\"}";
        post("/api/admin/staff", admin, tech2).andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("TECHNICIAN"));

        String weak = "{\"name\":\"A\",\"email\":\"weak@test.com\",\"password\":\"123\",\"role\":\"SALE\"}";
        post("/api/admin/staff", admin, weak).andExpect(status().isBadRequest());
        String asAdmin = "{\"name\":\"A\",\"email\":\"boss@test.com\",\"password\":\"Boss@1234\",\"role\":\"ADMIN\"}";
        post("/api/admin/staff", admin, asAdmin).andExpect(status().isBadRequest());
        String asMember = "{\"name\":\"A\",\"email\":\"mem@test.com\",\"password\":\"Mem@12345\",\"role\":\"MEMBER\"}";
        post("/api/admin/staff", admin, asMember).andExpect(status().isBadRequest());
        String noName = "{\"name\":\" \",\"email\":\"noname@test.com\",\"password\":\"Sale@1234\",\"role\":\"SALE\"}";
        post("/api/admin/staff", admin, noName).andExpect(status().isBadRequest());
        String badEmail = "{\"name\":\"A\",\"email\":\"not-an-email\",\"password\":\"Sale@1234\",\"role\":\"SALE\"}";
        post("/api/admin/staff", admin, badEmail).andExpect(status().isBadRequest());
    }

    @Test
    void adminChangesRole() throws Exception {
        patch("/api/admin/users/" + member.getUser_id() + "/role", admin, "{\"role\":\"SALE\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("SALE"));
        assertEquals(Users.Role.SALE, userRepository.findById(member.getUser_id()).get().getRole());
        patch("/api/admin/users/" + sale.getUser_id() + "/role", admin, "{\"role\":\"MEMBER\"}")
                .andExpect(status().isOk());
        patch("/api/admin/users/" + tech.getUser_id() + "/role", admin, "{\"role\":\"SALE\"}")
                .andExpect(status().isOk());
    }

    @Test
    void cannotGrantAdminOrChangeSelf() throws Exception {
        patch("/api/admin/users/" + member.getUser_id() + "/role", admin, "{\"role\":\"ADMIN\"}")
                .andExpect(status().isBadRequest());
        patch("/api/admin/users/" + admin.getUser_id() + "/role", admin, "{\"role\":\"SALE\"}")
                .andExpect(status().isBadRequest());
        Users otherAdmin = createAdmin("admin2@test.com");
        patch("/api/admin/users/" + otherAdmin.getUser_id() + "/role", admin, "{\"role\":\"MEMBER\"}")
                .andExpect(status().isBadRequest());
        patch("/api/admin/users/" + member.getUser_id() + "/role", admin, "{\"role\":\"BOSS\"}")
                .andExpect(status().isBadRequest());
        patch("/api/admin/users/" + member.getUser_id() + "/role", admin, "{}")
                .andExpect(status().isBadRequest());
        assertEquals(Users.Role.MEMBER, userRepository.findById(member.getUser_id()).get().getRole());
        assertEquals(Users.Role.ADMIN, userRepository.findById(admin.getUser_id()).get().getRole());
        assertEquals(Users.Role.ADMIN, userRepository.findById(otherAdmin.getUser_id()).get().getRole());
    }

    @Test
    void saleCannotChangePrice() throws Exception {
        sendProduct(productUrl(), false, sale, "{\"price\":5000}").andExpect(status().isForbidden());
        sendProduct(productUrl(), false, sale, "{\"priceTiers\":[]}").andExpect(status().isForbidden());
        sendProduct(productUrl(), false, sale, "{\"isActive\":false}").andExpect(status().isForbidden());
        sendProduct(productUrl(), false, sale, "{\"categoryId\":" + category.getCategory_id() + "}")
                .andExpect(status().isForbidden());
        sendProduct(productUrl(), false, sale, "{\"sku\":\"OTHER\"}").andExpect(status().isForbidden());
        Products saved = productRepository.findById(product.getProduct_id()).get();
        assertEquals(0, saved.getProduct_price().compareTo(new java.math.BigDecimal("100000")));
        assertTrue(saved.isIs_active());
        assertEquals("CPU-001", saved.getSku());

        sendProduct(productUrl(), false, sale, "{\"name\":\"Ryzen 5 7600\",\"description\":\"Moi\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Ryzen 5 7600"));
        sendProduct(productUrl(), false, admin, "{\"price\":120000}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(120000));
    }

    @Test
    void patchProductIgnoresQuantity() throws Exception {
        sendProduct(productUrl(), false, admin, "{\"quantity\":99}").andExpect(status().isOk());
        assertEquals(10, stockOf(product));
        sendProduct(productUrl(), false, sale, "{\"quantity\":99,\"description\":\"X\"}").andExpect(status().isOk());
        assertEquals(10, stockOf(product));
        assertEquals(0, stockMovementRepository.count());
    }

    @Test
    void createProductRecordsInitialStock() throws Exception {
        sendProduct("/api/admin/products", true, admin, newProductJson("NEW-9")).andExpect(status().isCreated());
        Products created = null;
        for (Products item : productRepository.findAll()) {
            if ("NEW-9".equals(item.getSku())) {
                created = item;
            }
        }
        assertNotNull(created);
        assertEquals(7, created.getQuantity());
        List<StockMovement> movements = stockMovementRepository.findAllOfProduct(created.getProduct_id());
        assertEquals(1, movements.size());
        assertEquals(StockMovement.Type.ADJUSTMENT, movements.get(0).getType());
        assertEquals(7, movements.get(0).getQuantityChange());
        assertEquals(7, movements.get(0).getQuantityAfter());
        assertEquals("Tồn đầu kỳ", movements.get(0).getReason());
    }

    @Test
    void stockAdjustRequiresReasonAndNoNegative() throws Exception {
        post(productUrl() + "/stock-adjust", sale, "{\"quantityChange\":5,\"reason\":\"  \"}")
                .andExpect(status().isBadRequest());
        post(productUrl() + "/stock-adjust", sale, "{\"quantityChange\":5}")
                .andExpect(status().isBadRequest());
        post(productUrl() + "/stock-adjust", sale, "{\"quantityChange\":0,\"reason\":\"Kiem kho\"}")
                .andExpect(status().isBadRequest());
        post(productUrl() + "/stock-adjust", sale, "{\"quantityChange\":-11,\"reason\":\"Kiem kho\"}")
                .andExpect(status().isBadRequest());
        assertEquals(10, stockOf(product));
        assertEquals(0, stockMovementRepository.count());

        post(productUrl() + "/stock-adjust", sale, "{\"quantityChange\":-4,\"reason\":\"Hang hong\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.type").value("ADJUSTMENT"))
                .andExpect(jsonPath("$.quantityChange").value(-4))
                .andExpect(jsonPath("$.quantityAfter").value(6))
                .andExpect(jsonPath("$.reason").value("Hang hong"));
        assertEquals(6, stockOf(product));
        post(productUrl() + "/stock-adjust", admin, "{\"quantityChange\":3,\"reason\":\"Kiem kho\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantityAfter").value(9));
        assertEquals(9, stockOf(product));
        post("/api/admin/products/99999/stock-adjust", admin, "{\"quantityChange\":3,\"reason\":\"Kiem kho\"}")
                .andExpect(status().isNotFound());
    }

    @Test
    void stockMovementsListed() throws Exception {
        post(productUrl() + "/stock-adjust", sale, "{\"quantityChange\":5,\"reason\":\"Nhap them\"}")
                .andExpect(status().isOk());
        post(productUrl() + "/stock-adjust", admin, "{\"quantityChange\":-2,\"reason\":\"Kiem kho\"}")
                .andExpect(status().isOk());
        get(productUrl() + "/stock-movements?page=0&size=10", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(1))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].quantityChange").value(-2))
                .andExpect(jsonPath("$.items[0].quantityAfter").value(13))
                .andExpect(jsonPath("$.items[0].createdBy").value(admin.getUser_name()))
                .andExpect(jsonPath("$.items[0].createdAt").exists())
                .andExpect(jsonPath("$.items[1].type").value("ADJUSTMENT"))
                .andExpect(jsonPath("$.items[1].quantityChange").value(5))
                .andExpect(jsonPath("$.items[1].createdBy").value(sale.getUser_name()));
        get(productUrl() + "/stock-movements?page=1&size=1", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.totalPages").value(2));
        get(productUrl() + "/stock-movements?size=0", admin).andExpect(status().isBadRequest());
        get("/api/admin/products/99999/stock-movements", admin).andExpect(status().isNotFound());
    }
}
