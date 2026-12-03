package Api;

import Model.Category;
import Model.Products;
import Model.Users;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminApiTest extends ApiTestBase {

    private Users admin;
    private Users member;
    private Category category;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        member = createMember("member@test.com");
        category = createCategory("MCU", null);
    }

    private String productJson(String sku, String price) {
        return "{\"name\":\"ESP32 DevKit\",\"sku\":\"" + sku + "\",\"price\":" + price
                + ",\"quantity\":20,\"categoryId\":" + category.getCategory_id() + "}";
    }

    private ResultActions sendProduct(String url, boolean isCreate, Users user, String dataJson, boolean withImage)
            throws Exception {
        MockMultipartHttpServletRequestBuilder builder = MockMvcRequestBuilders.multipart(url);
        if (!isCreate) {
            builder.with(request -> {
                request.setMethod("PATCH");
                return request;
            });
        }
        builder.file(new MockMultipartFile("data", "", "application/json", dataJson.getBytes()));
        if (withImage) {
            builder.file(new MockMultipartFile("images", "a.png", "image/png", new byte[]{1, 2, 3}));
        }
        builder.cookie(tokenFor(user));
        return mockMvc.perform(builder);
    }

    private ResultActions createProduct(String dataJson, boolean withImage) throws Exception {
        return sendProduct("/api/admin/products", true, admin, dataJson, withImage);
    }

    @Test
    void adminCanCreateProduct() throws Exception {
        String json = "{\"name\":\"ESP32 DevKit\",\"sku\":\"ESP-100\",\"price\":150000,\"quantity\":20,"
                + "\"categoryId\":" + category.getCategory_id() + ",\"minOrderQty\":2,"
                + "\"priceTiers\":[{\"minQty\":10,\"unitPrice\":140000}],"
                + "\"attributes\":[{\"name\":\"Voltage\",\"value\":\"3.3\",\"unit\":\"V\"}]}";
        createProduct(json, true)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sku").value("ESP-100"))
                .andExpect(jsonPath("$.minOrderQty").value(2))
                .andExpect(jsonPath("$.priceTiers.length()").value(1))
                .andExpect(jsonPath("$.attributes.length()").value(1));
        assertEquals(1, productRepository.count());
    }

    @Test
    void duplicateSkuReturns409() throws Exception {
        createProduct(productJson("DUP-1", "1000"), true).andExpect(status().isCreated());
        createProduct(productJson("DUP-1", "2000"), true).andExpect(status().isConflict());
        assertEquals(1, productRepository.count());
    }

    @Test
    void productValidationReturns400() throws Exception {
        createProduct(productJson("S-1", "0"), true).andExpect(status().isBadRequest());
        createProduct(productJson("S-2", "-5"), true).andExpect(status().isBadRequest());
        createProduct("{\"sku\":\"S-3\",\"price\":1000,\"quantity\":1,\"categoryId\":"
                + category.getCategory_id() + "}", true).andExpect(status().isBadRequest());
        createProduct("{\"name\":\"X\",\"price\":1000,\"quantity\":1,\"categoryId\":"
                + category.getCategory_id() + "}", true).andExpect(status().isBadRequest());
        createProduct("{\"name\":\"X\",\"sku\":\"S-4\",\"price\":1000,\"quantity\":-1,\"categoryId\":"
                + category.getCategory_id() + "}", true).andExpect(status().isBadRequest());
        createProduct("{\"name\":\"X\",\"sku\":\"S-5\",\"price\":1000,\"quantity\":1,\"categoryId\":99999}", true)
                .andExpect(status().isBadRequest());
        assertEquals(0, productRepository.count());
    }

    @Test
    void productNeedsAtLeastOneImage() throws Exception {
        createProduct(productJson("NOIMG", "1000"), false).andExpect(status().isBadRequest());
    }

    @Test
    void productImageMustBeAllowedType() throws Exception {
        String dataJson = productJson("BADIMG", "1000");
        MockMultipartHttpServletRequestBuilder builder = MockMvcRequestBuilders.multipart("/api/admin/products");
        builder.file(new MockMultipartFile("data", "", "application/json", dataJson.getBytes()));
        builder.file(new MockMultipartFile("images", "a.gif", "image/gif", new byte[]{1}));
        builder.cookie(tokenFor(admin));
        mockMvc.perform(builder).andExpect(status().isBadRequest());
    }

    @Test
    void priceTierMustBeBelowBasePrice() throws Exception {
        String json = "{\"name\":\"X\",\"sku\":\"TIER-1\",\"price\":1000,\"quantity\":5,\"categoryId\":"
                + category.getCategory_id() + ",\"priceTiers\":[{\"minQty\":5,\"unitPrice\":1500}]}";
        createProduct(json, true).andExpect(status().isBadRequest());
    }

    @Test
    void adminCanUpdateProduct() throws Exception {
        Products product = createProduct("Old", "OLD-1", category, "1000", 5);
        sendProduct("/api/admin/products/" + product.getProduct_id(), false, admin,
                "{\"name\":\"New name\",\"price\":2000}", false)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New name"))
                .andExpect(jsonPath("$.price").value(2000));
    }

    @Test
    void updateCannotTakeSkuOfAnotherProduct() throws Exception {
        createProduct("A", "SKU-A", category, "1000", 5);
        Products second = createProduct("B", "SKU-B", category, "1000", 5);
        sendProduct("/api/admin/products/" + second.getProduct_id(), false, admin, "{\"sku\":\"SKU-A\"}", false)
                .andExpect(status().isConflict());
    }

    @Test
    void deleteOnlyHidesProduct() throws Exception {
        Products product = createProduct("Old", "OLD-1", category, "1000", 5);
        delete("/api/admin/products/" + product.getProduct_id(), admin).andExpect(status().isOk());
        assertFalse(productRepository.findById(product.getProduct_id()).get().isIs_active());
        get("/api/products/" + product.getProduct_id(), null).andExpect(status().isNotFound());
        get("/api/admin/products/" + product.getProduct_id(), admin).andExpect(status().isOk());
    }

    @Test
    void adminProductListSupportsSearchAndPagingValidation() throws Exception {
        createProduct("ESP32", "ESP-1", category, "1000", 5);
        createProduct("Uno", "ARD-1", category, "1000", 5);
        get("/api/admin/products", admin).andExpect(jsonPath("$.totalElements").value(2));
        get("/api/admin/products?keyword=esp", admin).andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/products?size=101", admin).andExpect(status().isBadRequest());
    }

    @Test
    void memberCannotManageProducts() throws Exception {
        sendProduct("/api/admin/products", true, member, productJson("M-1", "1000"), true)
                .andExpect(status().isForbidden());
        get("/api/admin/products", member).andExpect(status().isForbidden());
    }

    private int createCategoryViaApi(String name, Integer parentId) throws Exception {
        String json = "{\"name\":\"" + name + "\"";
        if (parentId != null) {
            json = json + ",\"parentId\":" + parentId;
        }
        json = json + "}";
        post("/api/admin/categories", admin, json).andExpect(status().isCreated());
        return (int) categoryRepository.count();
    }

    @Test
    void adminCanCreateCategoryWithSlug() throws Exception {
        post("/api/admin/categories", admin, "{\"name\":\"Cam bien\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Cam bien"))
                .andExpect(jsonPath("$.slug").value("cam-bien"));
    }

    @Test
    void categoryNameIsRequired() throws Exception {
        post("/api/admin/categories", admin, "{\"name\":\"  \"}").andExpect(status().isBadRequest());
        post("/api/admin/categories", admin, "{}").andExpect(status().isBadRequest());
    }

    @Test
    void categoryTreeAllowsOnlyThreeLevels() throws Exception {
        int level1 = category.getCategory_id();
        int level2 = createCategoryViaApi("Level two", level1);
        int level3 = createCategoryViaApi("Level three", level2);
        post("/api/admin/categories", admin, "{\"name\":\"Level four\",\"parentId\":" + level3 + "}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(2001));
    }

    @Test
    void categoryCannotBecomeItsOwnDescendant() throws Exception {
        int level1 = category.getCategory_id();
        int level2 = createCategoryViaApi("Level two", level1);
        patch("/api/admin/categories/" + level1, admin, "{\"parentId\":" + level2 + "}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(2002));
        patch("/api/admin/categories/" + level1, admin, "{\"parentId\":" + level1 + "}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void movingSubtreeCannotExceedThreeLevels() throws Exception {
        int level1 = category.getCategory_id();
        int level2 = createCategoryViaApi("Level two", level1);
        int other1 = createCategoryViaApi("Other root", null);
        int other2 = createCategoryViaApi("Other child", other1);
        patch("/api/admin/categories/" + level2, admin, "{\"parentId\":" + other2 + "}")
                .andExpect(status().isOk());
        patch("/api/admin/categories/" + other1, admin, "{\"parentId\":" + level2 + "}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void categoryCanMoveToRoot() throws Exception {
        int level2 = createCategoryViaApi("Level two", category.getCategory_id());
        patch("/api/admin/categories/" + level2, admin, "{\"moveToRoot\":true}").andExpect(status().isOk());
        assertTrue(categoryRepository.findById(level2).get().getParent() == null);
    }

    @Test
    void categoryWithChildrenCannotBeDeleted() throws Exception {
        createCategoryViaApi("Level two", category.getCategory_id());
        delete("/api/admin/categories/" + category.getCategory_id(), admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(2003));
    }

    @Test
    void categoryWithProductsCannotBeDeleted() throws Exception {
        createProduct("ESP32", "ESP-1", category, "1000", 5);
        delete("/api/admin/categories/" + category.getCategory_id(), admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(2004));
    }

    @Test
    void emptyCategoryCanBeDeleted() throws Exception {
        delete("/api/admin/categories/" + category.getCategory_id(), admin).andExpect(status().isOk());
        assertEquals(0, categoryRepository.count());
        delete("/api/admin/categories/99999", admin).andExpect(status().isBadRequest());
    }

    @Test
    void memberCannotManageCategories() throws Exception {
        delete("/api/admin/categories/" + category.getCategory_id(), member).andExpect(status().isForbidden());
    }

    @Test
    void adminCanBanAndUnbanMember() throws Exception {
        patch("/api/admin/users/" + member.getUser_id() + "/ban", admin, null).andExpect(status().isOk());
        assertEquals(Users.Status.BANNED, userRepository.findById(member.getUser_id()).get().getStatus());
        patch("/api/admin/users/" + member.getUser_id() + "/unban", admin, null).andExpect(status().isOk());
        assertEquals(Users.Status.ACTIVE, userRepository.findById(member.getUser_id()).get().getStatus());
    }

    @Test
    void adminCannotBanAdminOrSelf() throws Exception {
        Users otherAdmin = createAdmin("admin2@test.com");
        patch("/api/admin/users/" + otherAdmin.getUser_id() + "/ban", admin, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(11001));
        patch("/api/admin/users/" + admin.getUser_id() + "/ban", admin, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(11002));
    }

    @Test
    void banMissingUserReturns400() throws Exception {
        patch("/api/admin/users/99999/ban", admin, null).andExpect(status().isBadRequest());
    }

    @Test
    void bannedMemberTokenStillRejectedByLogin() throws Exception {
        patch("/api/admin/users/" + member.getUser_id() + "/ban", admin, null);
        post("/api/login", null, "{\"email\":\"member@test.com\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void userListFiltersByStatusAndKeyword() throws Exception {
        patch("/api/admin/users/" + member.getUser_id() + "/ban", admin, null);
        get("/api/admin/users", admin).andExpect(jsonPath("$.totalElements").value(2));
        get("/api/admin/users?status=BANNED", admin).andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/users?keyword=admin", admin).andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/users?status=WRONG", admin).andExpect(status().isBadRequest());
    }

    @Test
    void dashboardReturnsExpectedKeys() throws Exception {
        get("/api/admin/dashboard", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.revenueByDay").isArray())
                .andExpect(jsonPath("$.revenueByDay.length()").value(30))
                .andExpect(jsonPath("$.ordersByStatus").exists())
                .andExpect(jsonPath("$.totals.totalRevenue").exists())
                .andExpect(jsonPath("$.totals.totalOrders").exists())
                .andExpect(jsonPath("$.totals.totalCustomers").value(1))
                .andExpect(jsonPath("$.topProducts").isArray())
                .andExpect(jsonPath("$.lowStockProducts").isArray());
    }

    @Test
    void dashboardListsLowStockProducts() throws Exception {
        createProduct("Low", "LOW-1", category, "1000", 2);
        createProduct("Plenty", "PLENTY-1", category, "1000", 500);
        get("/api/admin/dashboard", admin)
                .andExpect(jsonPath("$.lowStockProducts.length()").value(1))
                .andExpect(jsonPath("$.lowStockProducts[0].sku").value("LOW-1"));
    }

    @Test
    void dashboardDaysMustBeBetweenOneAndThreeSixtyFive() throws Exception {
        get("/api/admin/dashboard?days=0", admin).andExpect(status().isBadRequest());
        get("/api/admin/dashboard?days=1826", admin).andExpect(status().isBadRequest());
        get("/api/admin/dashboard?days=7", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.revenueByDay.length()").value(7));
    }
}
