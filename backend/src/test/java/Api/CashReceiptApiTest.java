package Api;

import Model.Category;
import Model.Products;
import Model.Users;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CashReceiptApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Users admin;
    private Users sale;
    private Users otherSale;
    private Users tech;
    private Users member;
    private Products cpu;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        otherSale = createUser("sale2@test.com", Users.Role.SALE);
        tech = createUser("tech@test.com", Users.Role.TECHNICIAN);
        member = createMember("member@test.com");
        Category category = createCategory("Linh kien", null);
        cpu = createProduct("Ryzen 5", "CPU-001", category, "100000", 10);
    }

    private String counterOrderJson(String extra) {
        String json = "{\"customerName\":\"Khach Vang Lai\",\"customerPhone\":\"0987654321\","
                + "\"paymentMethod\":\"CASH\",\"pickupAtStore\":true,\"shippingFee\":0";
        if (extra != null) {
            json = json + "," + extra;
        }
        return json + ",\"lines\":[{\"lineType\":\"STOCK\",\"productId\":" + cpu.getProduct_id()
                + ",\"quantity\":2,\"unitPrice\":95000}]}";
    }

    private JsonNode readJson(ResultActions result) throws Exception {
        MvcResult mvcResult = result.andReturn();
        return objectMapper.readTree(mvcResult.getResponse().getContentAsString());
    }

    private int createOrder(Users user, String extra) throws Exception {
        ResultActions result = post("/api/admin/orders", user, withQuote(counterOrderJson(extra)));
        result.andExpect(status().isCreated());
        return readJson(result).get("orderId").asInt();
    }

    private String receiptJson(String type, String method, String amount, String note) {
        String json = "{\"type\":\"" + type + "\",\"method\":\"" + method + "\",\"amount\":" + amount;
        if (note != null) {
            json = json + ",\"note\":\"" + note + "\"";
        }
        return json + "}";
    }

    private ResultActions addReceipt(Users user, int orderId, String json) throws Exception {
        return post("/api/admin/orders/" + orderId + "/receipts", user, json);
    }

    private int openShift(Users user, String openingCash) throws Exception {
        ResultActions result = post("/api/admin/shifts/open", user, "{\"openingCash\":" + openingCash + "}");
        result.andExpect(status().isCreated());
        return readJson(result).get("id").asInt();
    }

    private JsonNode getOrder(int orderId) throws Exception {
        ResultActions result = get("/api/admin/orders/" + orderId, admin);
        result.andExpect(status().isOk());
        return readJson(result);
    }

    private void assertMoney(String expected, JsonNode value) {
        assertEquals(0, value.decimalValue().compareTo(new BigDecimal(expected)));
    }

    private int countOrders() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM orders", Integer.class);
        return count;
    }

    @Test
    void cashReceiptWithoutOpenShiftIsRejected() throws Exception {
        int orderId = createOrder(sale, null);

        addReceipt(sale, orderId, receiptJson("COLLECT", "CASH", "50000", null))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(30000))
                .andExpect(jsonPath("$.message").value("Bạn cần mở ca trước khi thu tiền mặt"));

        ResultActions bank = addReceipt(sale, orderId, receiptJson("DEPOSIT", "BANK_TRANSFER", "50000", null));
        bank.andExpect(status().isCreated());
        JsonNode receipt = readJson(bank);
        String expectedCode = "PT" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyMMdd")) + "001";
        assertEquals(expectedCode, receipt.get("code").asText());
        assertTrue(receipt.get("shiftId").isNull());

        JsonNode order = getOrder(orderId);
        assertMoney("50000", order.get("paidAmount"));
        assertMoney("50000", order.get("depositAmount"));
        assertMoney("140000", order.get("remaining"));

        addReceipt(tech, orderId, receiptJson("COLLECT", "BANK_TRANSFER", "1000", null))
                .andExpect(status().isForbidden());
        addReceipt(member, orderId, receiptJson("COLLECT", "BANK_TRANSFER", "1000", null))
                .andExpect(status().isForbidden());
        addReceipt(sale, orderId, receiptJson("COLLECT", "BANK_TRANSFER", "0", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30009));
        addReceipt(sale, orderId, "{\"amount\":1000}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30008));
    }

    @Test
    void openAndCloseShiftComputesDifference() throws Exception {
        post("/api/admin/shifts/current/close", sale, "{\"countedCash\":0}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(30002));
        get("/api/admin/shifts/current", sale).andExpect(status().isNoContent());

        int shiftId = openShift(sale, "500000");
        post("/api/admin/shifts/open", sale, "{\"openingCash\":0}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(30001));

        int orderId = createOrder(sale, null);
        addReceipt(sale, orderId, receiptJson("DEPOSIT", "CASH", "100000", null)).andExpect(status().isCreated());
        addReceipt(sale, orderId, receiptJson("COLLECT", "BANK_TRANSFER", "50000", null)).andExpect(status().isCreated());
        addReceipt(sale, orderId, receiptJson("REFUND", "CASH", "20000", "Khach doi y"))
                .andExpect(status().isCreated());

        get("/api/admin/shifts/current", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(shiftId))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.cashTotal").value(100000))
                .andExpect(jsonPath("$.bankTotal").value(50000))
                .andExpect(jsonPath("$.refundTotal").value(20000))
                .andExpect(jsonPath("$.expectedCash").value(580000))
                .andExpect(jsonPath("$.receiptCount").value(3));

        post("/api/admin/shifts/current/close", sale, "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30004));
        post("/api/admin/shifts/current/close", sale, "{\"countedCash\":570000}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30005));
        post("/api/admin/shifts/current/close", sale, "{\"countedCash\":570000,\"note\":\"Thoi nham tien\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"))
                .andExpect(jsonPath("$.expectedCash").value(580000))
                .andExpect(jsonPath("$.countedCash").value(570000))
                .andExpect(jsonPath("$.difference").value(-10000))
                .andExpect(jsonPath("$.note").value("Thoi nham tien"));

        get("/api/admin/shifts/" + shiftId, sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.receipts.length()").value(3));

        openShift(sale, "200000");
        post("/api/admin/shifts/current/close", sale, "{\"countedCash\":200000}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.difference").value(0));
    }

    @Test
    void counterOrderDepositCreatesReceipt() throws Exception {
        post("/api/admin/orders", sale, withQuote(counterOrderJson("\"depositAmount\":50000")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(30000));
        assertEquals(0, countOrders());
        assertEquals(10, stockOf(cpu));

        int shiftId = openShift(sale, "0");
        int orderId = createOrder(sale, "\"depositAmount\":50000");
        JsonNode order = getOrder(orderId);
        assertMoney("50000", order.get("depositAmount"));
        assertMoney("50000", order.get("paidAmount"));
        assertMoney("140000", order.get("remaining"));
        assertEquals("UNPAID", order.get("paymentStatus").asText());

        get("/api/admin/orders/" + orderId + "/receipts", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].type").value("DEPOSIT"))
                .andExpect(jsonPath("$[0].method").value("CASH"))
                .andExpect(jsonPath("$[0].amount").value(50000))
                .andExpect(jsonPath("$[0].shiftId").value(shiftId));

        int bankOrderId = createOrder(otherSale, "\"depositAmount\":30000,\"depositMethod\":\"BANK_TRANSFER\"");
        get("/api/admin/orders/" + bankOrderId + "/receipts", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].method").value("BANK_TRANSFER"));

        patch("/api/admin/orders/" + orderId, sale, "{\"depositAmount\":60000}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30018));
        patch("/api/admin/orders/" + orderId, sale, "{\"depositAmount\":50000,\"note\":\"Giu nguyen coc\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.note").value("Giu nguyen coc"));
    }

    @Test
    void markPaidCreatesCollectReceipt() throws Exception {
        int orderId = createOrder(sale, "\"depositAmount\":40000,\"depositMethod\":\"BANK_TRANSFER\"");

        patch("/api/admin/orders/" + orderId + "/payment", sale, "{\"paymentStatus\":\"PAID\",\"method\":\"CASH\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(30000));

        openShift(sale, "0");
        patch("/api/admin/orders/" + orderId + "/payment", sale, "{\"paymentStatus\":\"PAID\",\"method\":\"CASH\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.paidAmount").value(190000))
                .andExpect(jsonPath("$.remaining").value(0));

        get("/api/admin/orders/" + orderId + "/receipts", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].type").value("COLLECT"))
                .andExpect(jsonPath("$[1].method").value("CASH"))
                .andExpect(jsonPath("$[1].amount").value(150000));

        int fullOrderId = createOrder(sale, "\"depositAmount\":190000,\"depositMethod\":\"BANK_TRANSFER\"");
        assertEquals("PAID", getOrder(fullOrderId).get("paymentStatus").asText());
        patch("/api/admin/orders/" + fullOrderId + "/payment", sale, "{\"paymentStatus\":\"PAID\"}")
                .andExpect(status().isOk());
        get("/api/admin/orders/" + fullOrderId + "/receipts", sale)
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void overpayAndRefundLimitAreChecked() throws Exception {
        int orderId = createOrder(sale, null);

        addReceipt(sale, orderId, receiptJson("COLLECT", "BANK_TRANSFER", "200000", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30010));
        addReceipt(sale, orderId, receiptJson("REFUND", "BANK_TRANSFER", "1000", "Hoan"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30011));

        addReceipt(sale, orderId, receiptJson("COLLECT", "BANK_TRANSFER", "100000", null))
                .andExpect(status().isCreated());
        addReceipt(sale, orderId, receiptJson("COLLECT", "BANK_TRANSFER", "90001", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30010));
        addReceipt(sale, orderId, receiptJson("REFUND", "BANK_TRANSFER", "100000", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30012));
        addReceipt(sale, orderId, receiptJson("REFUND", "BANK_TRANSFER", "150000", "Hoan het"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30011));

        ResultActions refund = addReceipt(sale, orderId, receiptJson("REFUND", "BANK_TRANSFER", "100000", "Hoan het"));
        refund.andExpect(status().isCreated());
        assertTrue(readJson(refund).get("code").asText().startsWith("PC"));

        JsonNode order = getOrder(orderId);
        assertMoney("0", order.get("paidAmount"));
        assertMoney("190000", order.get("remaining"));
        assertEquals("REFUNDED", order.get("paymentStatus").asText());
    }

    @Test
    void onlyAdminCancelsReceiptAndClosedShiftIsLocked() throws Exception {
        openShift(sale, "0");
        int orderId = createOrder(sale, null);
        ResultActions created = addReceipt(sale, orderId, receiptJson("COLLECT", "CASH", "190000", null));
        created.andExpect(status().isCreated());
        int receiptId = readJson(created).get("id").asInt();
        assertEquals("PAID", getOrder(orderId).get("paymentStatus").asText());

        post("/api/admin/receipts/" + receiptId + "/cancel", sale, "{\"reason\":\"Nham\"}")
                .andExpect(status().isForbidden());
        post("/api/admin/receipts/" + receiptId + "/cancel", admin, "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30014));
        post("/api/admin/receipts/" + receiptId + "/cancel", admin, "{\"reason\":\"Nham don\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cancelled").value(true))
                .andExpect(jsonPath("$.cancelReason").value("Nham don"));
        post("/api/admin/receipts/" + receiptId + "/cancel", admin, "{\"reason\":\"Lan nua\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30015));

        JsonNode order = getOrder(orderId);
        assertEquals("UNPAID", order.get("paymentStatus").asText());
        assertMoney("0", order.get("paidAmount"));
        assertMoney("190000", order.get("remaining"));

        ResultActions second = addReceipt(sale, orderId, receiptJson("DEPOSIT", "CASH", "10000", null));
        int secondId = readJson(second).get("id").asInt();
        post("/api/admin/shifts/current/close", sale, "{\"countedCash\":10000}").andExpect(status().isOk());
        post("/api/admin/receipts/" + secondId + "/cancel", admin, "{\"reason\":\"Nham\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(30016));
    }

    @Test
    void saleSeesOnlyOwnShifts() throws Exception {
        int saleShift = openShift(sale, "100000");
        int otherShift = openShift(otherSale, "200000");

        get("/api/admin/shifts", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].id").value(saleShift));
        get("/api/admin/shifts?staffId=" + otherSale.getUser_id(), sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].id").value(saleShift));
        get("/api/admin/shifts/" + otherShift, sale).andExpect(status().isForbidden());

        get("/api/admin/shifts", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
        get("/api/admin/shifts?staffId=" + otherSale.getUser_id(), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].id").value(otherShift));
        get("/api/admin/shifts/" + otherShift, admin).andExpect(status().isOk());

        get("/api/admin/shifts/current", tech).andExpect(status().isForbidden());
        get("/api/admin/shifts/current", member).andExpect(status().isForbidden());
        post("/api/admin/shifts/open", tech, "{\"openingCash\":0}").andExpect(status().isForbidden());
        get("/api/admin/receipts", tech).andExpect(status().isForbidden());
    }

    @Test
    void receiptListFiltersAndTotals() throws Exception {
        openShift(sale, "0");
        int orderId = createOrder(sale, null);
        addReceipt(sale, orderId, receiptJson("DEPOSIT", "CASH", "60000", null)).andExpect(status().isCreated());
        addReceipt(sale, orderId, receiptJson("COLLECT", "BANK_TRANSFER", "70000", null)).andExpect(status().isCreated());
        addReceipt(sale, orderId, receiptJson("REFUND", "CASH", "10000", "Bot gia")).andExpect(status().isCreated());

        ResultActions all = get("/api/admin/receipts", sale);
        all.andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.cashIn").value(60000))
                .andExpect(jsonPath("$.cashOut").value(10000))
                .andExpect(jsonPath("$.bankIn").value(70000))
                .andExpect(jsonPath("$.receiptCount").value(3));
        int firstId = readJson(all).get("items").get(2).get("id").asInt();

        get("/api/admin/receipts?method=CASH", sale)
                .andExpect(jsonPath("$.totalElements").value(2));
        get("/api/admin/receipts?type=REFUND", sale)
                .andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/receipts?keyword=khach", sale)
                .andExpect(jsonPath("$.totalElements").value(3));
        get("/api/admin/receipts?staffId=" + otherSale.getUser_id(), sale)
                .andExpect(jsonPath("$.totalElements").value(0));
        String today = LocalDate.now().toString();
        get("/api/admin/receipts?from=" + today + "&to=" + today, sale)
                .andExpect(jsonPath("$.totalElements").value(3));

        ResultActions one = get("/api/admin/receipts/" + firstId, sale);
        one.andExpect(status().isOk());
        JsonNode receipt = readJson(one);
        assertEquals("DEPOSIT", receipt.get("type").asText());
        assertEquals("Khach Vang Lai", receipt.get("customerName").asText());
        assertNull(receipt.get("cancelReason").textValue());
    }
}
