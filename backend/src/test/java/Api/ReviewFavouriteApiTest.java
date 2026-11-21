package Api;

import Model.Category;
import Model.Order;
import Model.Products;
import Model.Users;
import Repository.product.ReviewRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ReviewFavouriteApiTest extends ApiTestBase {

    @Autowired
    private ReviewRepository reviewRepository;

    private Users member;
    private Users other;
    private Users admin;
    private Products product;

    @BeforeEach
    void setUpData() {
        member = createMember("member@test.com");
        other = createMember("other@test.com");
        admin = createAdmin("admin@test.com");
        Category category = createCategory("MCU", null);
        product = createProduct("ESP32", "ESP-001", category, "100000", 50);
    }

    private String reviewJson(int rating, String comment) {
        return "{\"rating\":" + rating + ",\"comment\":\"" + comment + "\"}";
    }

    private String reviewUrl() {
        return "/api/products/" + product.getProduct_id() + "/reviews";
    }

    private int createReview(Users user, int rating) throws Exception {
        MvcResult result = post(reviewUrl(), user, reviewJson(rating, "Tot"))
                .andExpect(status().isCreated())
                .andReturn();
        String body = result.getResponse().getContentAsString();
        String idText = body.substring(body.indexOf("\"reviewId\":") + 11);
        return Integer.parseInt(idText.substring(0, idText.indexOf(",")));
    }

    @Test
    void cannotReviewWithoutPurchase() throws Exception {
        post(reviewUrl(), member, reviewJson(5, "Tot"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(7001));
    }

    @Test
    void cannotReviewWhenOrderIsNotDeliveredYet() throws Exception {
        createOrderWithStatus(member, product, 1, Order.Status.SHIPPING);
        post(reviewUrl(), member, reviewJson(5, "Tot")).andExpect(status().isBadRequest());
    }

    @Test
    void canReviewAfterDelivered() throws Exception {
        createOrderWithStatus(member, product, 1, Order.Status.DELIVERED);
        post(reviewUrl(), member, reviewJson(4, "Hang tot"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.rating").value(4))
                .andExpect(jsonPath("$.comment").value("Hang tot"));
    }

    @Test
    void onlyOneReviewPerProduct() throws Exception {
        createOrderWithStatus(member, product, 1, Order.Status.DELIVERED);
        createReview(member, 5);
        post(reviewUrl(), member, reviewJson(3, "Lan hai"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(7002));
    }

    @Test
    void ratingMustBeBetweenOneAndFive() throws Exception {
        createOrderWithStatus(member, product, 1, Order.Status.DELIVERED);
        post(reviewUrl(), member, reviewJson(0, "x")).andExpect(status().isBadRequest());
        post(reviewUrl(), member, reviewJson(6, "x")).andExpect(status().isBadRequest());
    }

    @Test
    void reviewListIsPublicAndShowsAverage() throws Exception {
        createOrderWithStatus(member, product, 1, Order.Status.DELIVERED);
        createOrderWithStatus(other, product, 1, Order.Status.DELIVERED);
        createReview(member, 5);
        createReview(other, 4);
        get(reviewUrl(), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reviewCount").value(2))
                .andExpect(jsonPath("$.averageRating").value(4.5))
                .andExpect(jsonPath("$.items.length()").value(2));
    }

    @Test
    void reviewListOfMissingProductReturns400() throws Exception {
        get("/api/products/99999/reviews", null).andExpect(status().isBadRequest());
    }

    @Test
    void ownerCanEditReview() throws Exception {
        createOrderWithStatus(member, product, 1, Order.Status.DELIVERED);
        int reviewId = createReview(member, 5);
        patch("/api/reviews/" + reviewId, member, reviewJson(2, "Doi y"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(2))
                .andExpect(jsonPath("$.comment").value("Doi y"));
    }

    @Test
    void otherMemberCannotEditOrDeleteReview() throws Exception {
        createOrderWithStatus(member, product, 1, Order.Status.DELIVERED);
        int reviewId = createReview(member, 5);
        patch("/api/reviews/" + reviewId, other, reviewJson(1, "Xau")).andExpect(status().isForbidden());
        delete("/api/reviews/" + reviewId, other).andExpect(status().isForbidden());
        assertEquals(1, reviewRepository.count());
    }

    @Test
    void ownerCanDeleteReview() throws Exception {
        createOrderWithStatus(member, product, 1, Order.Status.DELIVERED);
        int reviewId = createReview(member, 5);
        delete("/api/reviews/" + reviewId, member).andExpect(status().isNoContent());
        assertEquals(0, reviewRepository.count());
    }

    @Test
    void editingMissingReviewReturns404() throws Exception {
        patch("/api/reviews/99999", member, reviewJson(3, "x")).andExpect(status().isNotFound());
    }

    @Test
    void adminCanListAndDeleteAnyReview() throws Exception {
        createOrderWithStatus(member, product, 1, Order.Status.DELIVERED);
        int reviewId = createReview(member, 5);
        get("/api/admin/reviews", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        delete("/api/admin/reviews/" + reviewId, admin).andExpect(status().isNoContent());
        assertEquals(0, reviewRepository.count());
        get("/api/admin/reviews", member).andExpect(status().isForbidden());
    }

    @Test
    void favouriteToggleAddsThenRemoves() throws Exception {
        post("/api/favourites/" + product.getProduct_id(), member, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.favourite").value(true));
        get("/api/favourites", member).andExpect(jsonPath("$.length()").value(1));
        post("/api/favourites/" + product.getProduct_id(), member, null)
                .andExpect(jsonPath("$.favourite").value(false));
        get("/api/favourites", member).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void favouritesAreSeparatedPerUser() throws Exception {
        post("/api/favourites/" + product.getProduct_id(), member, null);
        get("/api/favourites", other).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void favouriteOfMissingProductIsRejected() throws Exception {
        post("/api/favourites/99999", member, null).andExpect(status().isBadRequest());
    }

    @Test
    void favouritesRequireLogin() throws Exception {
        get("/api/favourites", null).andExpect(status().isUnauthorized());
    }
}
