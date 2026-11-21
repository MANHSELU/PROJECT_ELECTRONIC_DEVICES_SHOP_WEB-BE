package Api;

import Model.Category;
import Model.Products;
import Model.Users;
import Repository.product.ShoppingCartRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CartApiTest extends ApiTestBase {

    @Autowired
    private ShoppingCartRepository cartRepository;

    private Users member;
    private Users other;
    private Products product;

    @BeforeEach
    void setUpData() {
        member = createMember("member@test.com");
        other = createMember("other@test.com");
        Category category = createCategory("MCU", null);
        product = createProduct("ESP32", "ESP-001", category, "100000", 10);
    }

    private String itemJson(Products p, int quantity) {
        return "{\"productId\":" + p.getProduct_id() + ",\"quantity\":" + quantity + "}";
    }

    private int firstCartItemId(Users user) {
        return cartRepository.FindListByUser_Id(user.getUser_id()).get(0).getCart_id();
    }

    @Test
    void addItemCreatesCartLine() throws Exception {
        post("/api/cart/items", member, itemJson(product, 3)).andExpect(status().isCreated());
        get("/api/cart", member)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].quantity").value(3))
                .andExpect(jsonPath("$.items[0].unitPrice").value(100000))
                .andExpect(jsonPath("$.items[0].lineTotal").value(300000))
                .andExpect(jsonPath("$.totalPrice").value(300000))
                .andExpect(jsonPath("$.totalItems").value(3));
    }

    @Test
    void addingSameProductMergesQuantity() throws Exception {
        post("/api/cart/items", member, itemJson(product, 2)).andExpect(status().isCreated());
        post("/api/cart/items", member, itemJson(product, 3)).andExpect(status().isCreated());
        get("/api/cart", member)
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].quantity").value(5));
    }

    @Test
    void cannotAddMoreThanStock() throws Exception {
        post("/api/cart/items", member, itemJson(product, 11))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(3002));
    }

    @Test
    void mergedQuantityCannotExceedStock() throws Exception {
        post("/api/cart/items", member, itemJson(product, 8)).andExpect(status().isCreated());
        post("/api/cart/items", member, itemJson(product, 3)).andExpect(status().isBadRequest());
    }

    @Test
    void quantityBelowOneIsRejected() throws Exception {
        post("/api/cart/items", member, itemJson(product, 0)).andExpect(status().isBadRequest());
        post("/api/cart/items", member, itemJson(product, -2)).andExpect(status().isBadRequest());
    }

    @Test
    void addingMissingProductIsRejected() throws Exception {
        post("/api/cart/items", member, "{\"productId\":99999,\"quantity\":1}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void updateChangesQuantity() throws Exception {
        post("/api/cart/items", member, itemJson(product, 2));
        int itemId = firstCartItemId(member);
        patch("/api/cart/items/" + itemId, member, "{\"quantity\":6}").andExpect(status().isOk());
        get("/api/cart", member).andExpect(jsonPath("$.items[0].quantity").value(6));
    }

    @Test
    void updateCannotExceedStock() throws Exception {
        post("/api/cart/items", member, itemJson(product, 2));
        int itemId = firstCartItemId(member);
        patch("/api/cart/items/" + itemId, member, "{\"quantity\":11}").andExpect(status().isBadRequest());
    }

    @Test
    void deleteRemovesCartLine() throws Exception {
        post("/api/cart/items", member, itemJson(product, 2));
        int itemId = firstCartItemId(member);
        delete("/api/cart/items/" + itemId, member).andExpect(status().isOk());
        get("/api/cart", member).andExpect(jsonPath("$.items.length()").value(0));
    }

    @Test
    void clearCartRemovesEverything() throws Exception {
        post("/api/cart/items", member, itemJson(product, 2));
        delete("/api/cart", member).andExpect(status().isOk());
        assertEquals(0, cartRepository.FindListByUser_Id(member.getUser_id()).size());
    }

    @Test
    void otherUsersCartItemReturns404() throws Exception {
        post("/api/cart/items", member, itemJson(product, 2));
        int itemId = firstCartItemId(member);
        patch("/api/cart/items/" + itemId, other, "{\"quantity\":3}").andExpect(status().isNotFound());
        delete("/api/cart/items/" + itemId, other).andExpect(status().isNotFound());
        assertEquals(1, cartRepository.FindListByUser_Id(member.getUser_id()).size());
    }

    @Test
    void cartsAreSeparatedPerUser() throws Exception {
        post("/api/cart/items", member, itemJson(product, 2));
        get("/api/cart", other).andExpect(jsonPath("$.items.length()").value(0));
    }

    @Test
    void addingBelowMoqRaisesQuantityToMoq() throws Exception {
        product.setMin_order_qty(5);
        productRepository.save(product);
        post("/api/cart/items", member, itemJson(product, 2)).andExpect(status().isCreated());
        get("/api/cart", member)
                .andExpect(jsonPath("$.items[0].quantity").value(5))
                .andExpect(jsonPath("$.items[0].minOrderQty").value(5));
    }

    @Test
    void updateBelowMoqIsRejected() throws Exception {
        product.setMin_order_qty(5);
        productRepository.save(product);
        post("/api/cart/items", member, itemJson(product, 6));
        int itemId = firstCartItemId(member);
        patch("/api/cart/items/" + itemId, member, "{\"quantity\":3}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(17000));
    }

    @Test
    void priceTierLowersUnitPrice() throws Exception {
        addPriceTier(product, 5, "90000");
        addPriceTier(product, 8, "80000");
        post("/api/cart/items", member, itemJson(product, 2));
        get("/api/cart", member).andExpect(jsonPath("$.items[0].unitPrice").value(100000));

        int itemId = firstCartItemId(member);
        patch("/api/cart/items/" + itemId, member, "{\"quantity\":5}");
        get("/api/cart", member)
                .andExpect(jsonPath("$.items[0].unitPrice").value(90000))
                .andExpect(jsonPath("$.items[0].lineTotal").value(450000));

        patch("/api/cart/items/" + itemId, member, "{\"quantity\":9}");
        get("/api/cart", member)
                .andExpect(jsonPath("$.items[0].unitPrice").value(80000))
                .andExpect(jsonPath("$.totalPrice").value(720000));
    }

    @Test
    void legacyAddToCartEndpointWorks() throws Exception {
        post("/api/addToCart", member, "{\"product_id\":" + product.getProduct_id() + "}")
                .andExpect(status().isCreated());
    }
}
