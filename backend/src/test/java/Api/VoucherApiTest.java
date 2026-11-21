package Api;

import Model.Category;
import Model.Products;
import Model.Users;
import Model.Voucher;
import Repository.product.VoucherRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class VoucherApiTest extends ApiTestBase {

    @Autowired
    private VoucherRepository voucherRepository;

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

    private Voucher saveVoucher(String code, Voucher.Type type, String value, String minOrder) {
        Voucher voucher = new Voucher();
        voucher.setCode(code);
        voucher.setType(type);
        voucher.setValue(new BigDecimal(value));
        voucher.setMinOrderAmount(new BigDecimal(minOrder));
        return voucherRepository.save(voucher);
    }

    private String validateJson(String code, int subtotal) {
        return "{\"code\":\"" + code + "\",\"subtotal\":" + subtotal + "}";
    }

    private int readOrderId(MvcResult result) throws Exception {
        String body = result.getResponse().getContentAsString();
        String idText = body.substring(body.indexOf("\"orderId\":") + 10);
        idText = idText.substring(0, idText.indexOf(","));
        return Integer.parseInt(idText);
    }


    @Test
    void adminCanCreateVoucher() throws Exception {
        String json = "{\"code\":\"sale10\",\"type\":\"PERCENT\",\"value\":10,\"minOrderAmount\":100000,"
                + "\"maxDiscount\":50000,\"usageLimit\":5}";
        post("/api/admin/vouchers", admin, json)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("SALE10"))
                .andExpect(jsonPath("$.type").value("PERCENT"))
                .andExpect(jsonPath("$.usedCount").value(0))
                .andExpect(jsonPath("$.isActive").value(true));
        assertEquals(1, voucherRepository.count());
    }

    @Test
    void duplicateCodeReturns409() throws Exception {
        saveVoucher("SALE10", Voucher.Type.FIXED, "10000", "0");
        String json = "{\"code\":\"SALE10\",\"type\":\"FIXED\",\"value\":5000,\"minOrderAmount\":0}";
        post("/api/admin/vouchers", admin, json).andExpect(status().isConflict());
    }

    @Test
    void invalidVoucherDataReturns400() throws Exception {
        post("/api/admin/vouchers", admin,
                "{\"code\":\"BIG\",\"type\":\"PERCENT\",\"value\":150,\"minOrderAmount\":0}")
                .andExpect(status().isBadRequest());
        post("/api/admin/vouchers", admin,
                "{\"code\":\"ZERO\",\"type\":\"FIXED\",\"value\":0,\"minOrderAmount\":0}")
                .andExpect(status().isBadRequest());
        post("/api/admin/vouchers", admin,
                "{\"code\":\"AB\",\"type\":\"FIXED\",\"value\":1000,\"minOrderAmount\":0}")
                .andExpect(status().isBadRequest());
        post("/api/admin/vouchers", admin,
                "{\"code\":\"DATES\",\"type\":\"FIXED\",\"value\":1000,\"minOrderAmount\":0,"
                        + "\"startAt\":\"2030-02-01T00:00:00\",\"endAt\":\"2030-01-01T00:00:00\"}")
                .andExpect(status().isBadRequest());
        assertEquals(0, voucherRepository.count());
    }

    @Test
    void adminCanListAndUpdateVoucher() throws Exception {
        Voucher voucher = saveVoucher("SALE10", Voucher.Type.FIXED, "10000", "0");
        get("/api/admin/vouchers", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].code").value("SALE10"));
        patch("/api/admin/vouchers/" + voucher.getId(), admin, "{\"value\":20000}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.value").value(20000));
        patch("/api/admin/vouchers/99999", admin, "{\"value\":20000}").andExpect(status().isNotFound());
    }

    @Test
    void deleteDeactivatesVoucher() throws Exception {
        Voucher voucher = saveVoucher("SALE10", Voucher.Type.FIXED, "10000", "0");
        delete("/api/admin/vouchers/" + voucher.getId(), admin).andExpect(status().isNoContent());
        assertFalse(voucherRepository.findById(voucher.getId()).get().isActive());
        post("/api/vouchers/validate", member, validateJson("SALE10", 200000))
                .andExpect(jsonPath("$.valid").value(false));
    }


    @Test
    void unknownCodeReturnsValidFalseNot400() throws Exception {
        post("/api/vouchers/validate", member, validateJson("NOPE", 200000))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(false))
                .andExpect(jsonPath("$.discountAmount").value(0));
    }

    @Test
    void blankCodeAndNegativeSubtotalReturnValidFalse() throws Exception {
        post("/api/vouchers/validate", member, validateJson("", 200000))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(false));
        post("/api/vouchers/validate", member, validateJson("ANY", -5))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(false));
    }

    @Test
    void percentVoucherComputesDiscount() throws Exception {
        saveVoucher("SALE10", Voucher.Type.PERCENT, "10", "0");
        post("/api/vouchers/validate", member, validateJson("sale10", 250000))
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.discountAmount").value(25000));
    }

    @Test
    void percentVoucherIsCappedByMaxDiscount() throws Exception {
        Voucher voucher = saveVoucher("SALE50", Voucher.Type.PERCENT, "50", "0");
        voucher.setMaxDiscount(new BigDecimal("30000"));
        voucherRepository.save(voucher);
        post("/api/vouchers/validate", member, validateJson("SALE50", 200000))
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.discountAmount").value(30000));
    }

    @Test
    void fixedVoucherNeverExceedsSubtotal() throws Exception {
        saveVoucher("MINUS50K", Voucher.Type.FIXED, "50000", "0");
        post("/api/vouchers/validate", member, validateJson("MINUS50K", 200000))
                .andExpect(jsonPath("$.discountAmount").value(50000));
        post("/api/vouchers/validate", member, validateJson("MINUS50K", 20000))
                .andExpect(jsonPath("$.discountAmount").value(20000));
    }

    @Test
    void minimumOrderAmountIsChecked() throws Exception {
        saveVoucher("BIGONLY", Voucher.Type.FIXED, "10000", "300000");
        post("/api/vouchers/validate", member, validateJson("BIGONLY", 299999))
                .andExpect(jsonPath("$.valid").value(false));
        post("/api/vouchers/validate", member, validateJson("BIGONLY", 300000))
                .andExpect(jsonPath("$.valid").value(true));
    }

    @Test
    void expiredAndNotStartedVouchersAreInvalid() throws Exception {
        Voucher expired = saveVoucher("OLD", Voucher.Type.FIXED, "10000", "0");
        expired.setEndAt(LocalDateTime.now().minusDays(1));
        voucherRepository.save(expired);
        Voucher future = saveVoucher("SOON", Voucher.Type.FIXED, "10000", "0");
        future.setStartAt(LocalDateTime.now().plusDays(1));
        voucherRepository.save(future);
        post("/api/vouchers/validate", member, validateJson("OLD", 200000))
                .andExpect(jsonPath("$.valid").value(false));
        post("/api/vouchers/validate", member, validateJson("SOON", 200000))
                .andExpect(jsonPath("$.valid").value(false));
    }

    @Test
    void usageLimitIsChecked() throws Exception {
        Voucher voucher = saveVoucher("LIMITED", Voucher.Type.FIXED, "10000", "0");
        voucher.setUsageLimit(2);
        voucher.setUsedCount(2);
        voucherRepository.save(voucher);
        post("/api/vouchers/validate", member, validateJson("LIMITED", 200000))
                .andExpect(jsonPath("$.valid").value(false));
    }

    @Test
    void validateRequiresLogin() throws Exception {
        post("/api/vouchers/validate", null, validateJson("ANY", 1000)).andExpect(status().isUnauthorized());
    }


    @Test
    void orderWithVoucherSubtractsDiscount() throws Exception {
        saveVoucher("SALE10", Voucher.Type.PERCENT, "10", "0");
        addToCart(member, product, 2);
        post("/api/orders", member, orderJson("\"voucherCode\":\"sale10\""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.voucherCode").value("SALE10"))
                .andExpect(jsonPath("$.discountAmount").value(20000))
                .andExpect(jsonPath("$.shippingFee").value(30000))
                .andExpect(jsonPath("$.totalPrice").value(210000));
        assertEquals(1, voucherRepository.findByCode("SALE10").getUsedCount());
    }

    @Test
    void invalidVoucherRejectsOrderAndChangesNothing() throws Exception {
        addToCart(member, product, 2);
        post("/api/orders", member, orderJson("\"voucherCode\":\"NOPE\""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(18004));
        assertEquals(50, stockOf(product));
        assertEquals(0, orderRepository.count());
    }

    @Test
    void usageLimitBlocksSecondOrder() throws Exception {
        Voucher voucher = saveVoucher("ONCE", Voucher.Type.FIXED, "10000", "0");
        voucher.setUsageLimit(1);
        voucherRepository.save(voucher);
        addToCart(member, product, 1);
        post("/api/orders", member, orderJson("\"voucherCode\":\"ONCE\"")).andExpect(status().isCreated());
        addToCart(member, product, 1);
        post("/api/orders", member, orderJson("\"voucherCode\":\"ONCE\""))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cancelGivesVoucherUseBack() throws Exception {
        Voucher voucher = saveVoucher("ONCE", Voucher.Type.FIXED, "10000", "0");
        voucher.setUsageLimit(1);
        voucherRepository.save(voucher);
        addToCart(member, product, 1);
        MvcResult result = post("/api/orders", member, orderJson("\"voucherCode\":\"ONCE\""))
                .andExpect(status().isCreated()).andReturn();
        int orderId = readOrderId(result);
        assertEquals(1, voucherRepository.findByCode("ONCE").getUsedCount());

        patch("/api/orders/" + orderId + "/cancel", member, null).andExpect(status().isOk());
        assertEquals(0, voucherRepository.findByCode("ONCE").getUsedCount());
        post("/api/vouchers/validate", member, validateJson("ONCE", 100000))
                .andExpect(jsonPath("$.valid").value(true));
    }

    @Test
    void adminCancelGivesVoucherUseBack() throws Exception {
        saveVoucher("SALE10", Voucher.Type.PERCENT, "10", "0");
        addToCart(member, product, 1);
        MvcResult result = post("/api/orders", member, orderJson("\"voucherCode\":\"SALE10\""))
                .andExpect(status().isCreated()).andReturn();
        int orderId = readOrderId(result);
        patch("/api/admin/orders/" + orderId + "/status", admin, "{\"status\":\"CANCELLED\"}")
                .andExpect(status().isOk());
        assertEquals(0, voucherRepository.findByCode("SALE10").getUsedCount());
    }
}
