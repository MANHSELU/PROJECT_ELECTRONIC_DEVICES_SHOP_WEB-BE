package Api;

import Model.Category;
import Model.Products;
import Model.Reviews;
import Model.Users;
import Model.Voucher;
import Repository.product.ReviewRepository;
import Repository.product.VoucherRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class HomeSectionsApiTest extends ApiTestBase {

    @Autowired
    private ReviewRepository reviewRepository;
    @Autowired
    private VoucherRepository voucherRepository;

    private Products firstProduct;
    private Products secondProduct;

    @BeforeEach
    void setUpData() {
        Category category = createCategory("CPU", null);
        firstProduct = createProduct("Ryzen 5", "CPU-001", category, "4000000", 10);
        secondProduct = createProduct("Core i5", "CPU-002", category, "4500000", 10);
    }

    private Reviews saveReview(Users user, Products product, int rating, String comment, int hoursAgo) {
        Reviews review = new Reviews();
        review.setUser(user);
        review.setProduct(product);
        review.setRating(rating);
        review.setComment(comment);
        review.setCreateAt(LocalDateTime.now().minusHours(hoursAgo));
        review.setUpdatedAt(LocalDateTime.now().minusHours(hoursAgo));
        return reviewRepository.save(review);
    }

    private Voucher saveVoucher(String code) {
        Voucher voucher = new Voucher();
        voucher.setCode(code);
        voucher.setType(Voucher.Type.FIXED);
        voucher.setValue(new BigDecimal("50000"));
        voucher.setMinOrderAmount(new BigDecimal("500000"));
        return voucherRepository.save(voucher);
    }

    private Voucher saveVoucherEndingIn(String code, int days) {
        Voucher voucher = saveVoucher(code);
        voucher.setEndAt(LocalDateTime.now().plusDays(days));
        return voucherRepository.save(voucher);
    }


    @Test
    void latestReviewsShowOnlyGoodReviewsWithComment() throws Exception {
        Users anna = createMember("anna@test.com");
        Users binh = createMember("binh@test.com");
        Users chi = createMember("chi@test.com");
        saveReview(anna, firstProduct, 5, "Rat tot", 3);
        saveReview(binh, firstProduct, 3, "Binh thuong", 1);
        saveReview(chi, firstProduct, 4, "   ", 1);
        saveReview(anna, secondProduct, 4, "Chay mat", 1);
        saveReview(binh, secondProduct, 5, null, 1);

        get("/api/reviews/latest", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].comment").value("Chay mat"))
                .andExpect(jsonPath("$[0].rating").value(4))
                .andExpect(jsonPath("$[0].userName").value("User anna@test.com"))
                .andExpect(jsonPath("$[0].productId").value(secondProduct.getProduct_id()))
                .andExpect(jsonPath("$[0].productName").value("Core i5"))
                .andExpect(jsonPath("$[0].reviewId").exists())
                .andExpect(jsonPath("$[0].createdAt").exists())
                .andExpect(jsonPath("$[1].comment").value("Rat tot"));
    }

    @Test
    void latestReviewsDoNotContainEmail() throws Exception {
        Users anna = createMember("anna@test.com");
        anna.setUser_name("Anna");
        userRepository.save(anna);
        saveReview(anna, firstProduct, 5, "Rat tot", 1);

        MvcResult result = get("/api/reviews/latest", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].userName").value("Anna"))
                .andExpect(jsonPath("$[0].email").doesNotExist())
                .andReturn();
        String body = result.getResponse().getContentAsString();
        assertFalse(body.contains("anna@test.com"));
        assertFalse(body.contains("\"email\""));
    }

    @Test
    void latestReviewsRespectLimit() throws Exception {
        for (int i = 1; i <= 8; i++) {
            Users user = createMember("user" + i + "@test.com");
            saveReview(user, firstProduct, 5, "Review " + i, i);
        }

        get("/api/reviews/latest", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[0].comment").value("Review 1"));
        get("/api/reviews/latest?limit=3", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[2].comment").value("Review 3"));
        get("/api/reviews/latest?limit=12", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(8)));
    }

    @Test
    void latestReviewsRejectLimitOutOfRange() throws Exception {
        get("/api/reviews/latest?limit=0", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(19000));
        get("/api/reviews/latest?limit=13", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(19000));
    }

    @Test
    void latestReviewsArePublic() throws Exception {
        get("/api/reviews/latest", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }


    @Test
    void activeVouchersExcludeUnusableOnes() throws Exception {
        saveVoucher("OPEN");
        Voucher inactive = saveVoucher("OFF");
        inactive.setActive(false);
        voucherRepository.save(inactive);
        Voucher notStarted = saveVoucher("SOON");
        notStarted.setStartAt(LocalDateTime.now().plusDays(1));
        voucherRepository.save(notStarted);
        Voucher expired = saveVoucher("OLD");
        expired.setEndAt(LocalDateTime.now().minusDays(1));
        voucherRepository.save(expired);
        Voucher usedUp = saveVoucher("GONE");
        usedUp.setUsageLimit(3);
        usedUp.setUsedCount(3);
        voucherRepository.save(usedUp);
        Voucher started = saveVoucher("STARTED");
        started.setStartAt(LocalDateTime.now().minusDays(1));
        started.setUsageLimit(3);
        started.setUsedCount(2);
        voucherRepository.save(started);

        get("/api/vouchers/active", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].code").value("OPEN"))
                .andExpect(jsonPath("$[1].code").value("STARTED"));
    }

    @Test
    void activeVouchersHaveExpectedFields() throws Exception {
        Voucher voucher = saveVoucherEndingIn("SALE50K", 2);
        voucher.setMaxDiscount(new BigDecimal("50000"));
        voucherRepository.save(voucher);

        get("/api/vouchers/active", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").value("SALE50K"))
                .andExpect(jsonPath("$[0].type").value("FIXED"))
                .andExpect(jsonPath("$[0].value").value(50000))
                .andExpect(jsonPath("$[0].minOrderAmount").value(500000))
                .andExpect(jsonPath("$[0].maxDiscount").value(50000))
                .andExpect(jsonPath("$[0].endAt").exists())
                .andExpect(jsonPath("$[0].usedCount").doesNotExist())
                .andExpect(jsonPath("$[0].id").doesNotExist());
    }

    @Test
    void activeVouchersEndingSoonestComeFirst() throws Exception {
        saveVoucher("FOREVER");
        saveVoucherEndingIn("LATE", 10);
        saveVoucherEndingIn("EARLY", 1);
        saveVoucherEndingIn("MIDDLE", 5);

        get("/api/vouchers/active", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[0].code").value("EARLY"))
                .andExpect(jsonPath("$[1].code").value("MIDDLE"))
                .andExpect(jsonPath("$[2].code").value("LATE"))
                .andExpect(jsonPath("$[3].code").value("FOREVER"));
    }

    @Test
    void activeVouchersReturnAtMostSix() throws Exception {
        for (int i = 1; i <= 8; i++) {
            saveVoucherEndingIn("CODE" + i, i);
        }

        get("/api/vouchers/active", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[0].code").value("CODE1"))
                .andExpect(jsonPath("$[5].code").value("CODE6"));
    }

    @Test
    void activeVouchersArePublicButValidateStillNeedsLogin() throws Exception {
        saveVoucher("OPEN");
        get("/api/vouchers/active", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
        post("/api/vouchers/validate", null, "{\"code\":\"OPEN\",\"subtotal\":1000000}")
                .andExpect(status().isUnauthorized());
    }
}
