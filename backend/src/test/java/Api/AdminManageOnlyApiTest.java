package Api;

import Model.Category;
import Model.Order;
import Model.Products;
import Model.Users;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminManageOnlyApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Users admin;
    private Users sale;
    private Products cpu;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        Category category = createCategory("Linh kien", null);
        cpu = createProduct("Ryzen 5", "CPU-001", category, "100000", 20);
    }

    private String quoteJson() {
        return "{\"customerName\":\"Tran Van B\",\"customerPhone\":\"0987654321\",\"lines\":[{\"lineType\":\"STOCK\","
                + "\"productId\":" + cpu.getProduct_id() + ",\"quantity\":1}]}";
    }

    private String counterOrderJson(boolean needsAssembly) {
        return "{\"customerName\":\"Khach Vang Lai\",\"customerPhone\":\"0987654321\",\"paymentMethod\":\"CASH\","
                + "\"pickupAtStore\":true,\"shippingFee\":0,\"depositAmount\":0,\"needsAssembly\":" + needsAssembly
                + ",\"lines\":[{\"lineType\":\"STOCK\",\"productId\":" + cpu.getProduct_id()
                + ",\"quantity\":1,\"unitPrice\":100000}]}";
    }

    private String buildJson() {
        return "{\"name\":\"Cau hinh\",\"template\":true,\"items\":[{\"productId\":" + cpu.getProduct_id()
                + ",\"quantity\":1}]}";
    }

    private JsonNode readJson(ResultActions result) throws Exception {
        MvcResult mvcResult = result.andReturn();
        return objectMapper.readTree(mvcResult.getResponse().getContentAsString());
    }

    private int createId(String url, String json, String idField) throws Exception {
        ResultActions result = post(url, sale, json);
        result.andExpect(status().isCreated());
        return readJson(result).get(idField).asInt();
    }

    private String orderStatusInDb(int orderId) {
        return jdbcTemplate.queryForObject("SELECT status FROM orders WHERE order_id = ?", String.class, orderId);
    }

    private ResultActions put(String url, Users user, String json) throws Exception {
        return mockMvc.perform(MockMvcRequestBuilders.put(url)
                .cookie(tokenFor(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    @Test
    void adminCanOnlyViewQuotes() throws Exception {
        int quoteId = createId("/api/admin/quotes", quoteJson(), "id");

        post("/api/admin/quotes", admin, quoteJson()).andExpect(status().isForbidden());
        patch("/api/admin/quotes/" + quoteId, admin, quoteJson()).andExpect(status().isForbidden());
        post("/api/admin/quotes/" + quoteId + "/send", admin, null).andExpect(status().isForbidden());
        post("/api/admin/quotes/" + quoteId + "/cancel", admin, null).andExpect(status().isForbidden());

        post("/api/admin/quotes/" + quoteId + "/send", sale, null).andExpect(status().isOk());
        get("/api/admin/quotes", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        ResultActions detail = get("/api/admin/quotes/" + quoteId, admin);
        detail.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("SENT"));
        String shareToken = readJson(detail).get("shareToken").asText();
        get("/api/quotes/view/" + shareToken, admin).andExpect(status().isOk());
    }

    @Test
    void adminCannotCreateOrChangeOrders() throws Exception {
        int orderId = createId("/api/admin/orders", withQuote(counterOrderJson(false)), "orderId");

        post("/api/admin/orders", admin, withQuote(counterOrderJson(false))).andExpect(status().isForbidden());
        patch("/api/admin/orders/" + orderId, admin, "{\"note\":\"x\"}").andExpect(status().isForbidden());
        patch("/api/admin/orders/" + orderId + "/status", admin, "{\"status\":\"DELIVERED\"}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(4009));
        patch("/api/admin/orders/" + orderId + "/status", admin, "{\"status\":\"SHIPPING\"}")
                .andExpect(status().isForbidden());
        patch("/api/admin/orders/" + orderId + "/payment", admin,
                "{\"paymentStatus\":\"PAID\",\"method\":\"BANK_TRANSFER\"}")
                .andExpect(status().isForbidden());
        post("/api/admin/orders/" + orderId + "/receipts", admin,
                "{\"type\":\"COLLECT\",\"method\":\"BANK_TRANSFER\",\"amount\":1000}")
                .andExpect(status().isForbidden());

        assertEquals("READY", orderStatusInDb(orderId));
        get("/api/admin/orders", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/orders/" + orderId, admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("UNPAID"));
        get("/api/admin/orders/" + orderId + "/receipts", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void adminCannotConfirmWebOrderButCanCancelIt() throws Exception {
        Users member = createMember("member@test.com");
        Order order = createOrderWithStatus(member, cpu, 1, Order.Status.PENDING);
        String url = "/api/admin/orders/" + order.getOrder_id() + "/status";

        patch(url, admin, "{\"status\":\"READY\"}").andExpect(status().isForbidden());
        assertEquals("PENDING", orderStatusInDb(order.getOrder_id()));

        patch(url, admin, "{\"status\":\"CANCELLED\",\"note\":\"Khach bom hang\",\"trackingCode\":\"X1\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.trackingCode").doesNotExist());
        assertEquals("CANCELLED", orderStatusInDb(order.getOrder_id()));
    }

    @Test
    void adminViewsAndCancelsReceiptsButHasNoShiftActions() throws Exception {
        int orderId = createId("/api/admin/orders", withQuote(counterOrderJson(false)), "orderId");
        int shiftId = createId("/api/admin/shifts/open", "{\"openingCash\":0}", "id");
        int receiptId = createId("/api/admin/orders/" + orderId + "/receipts",
                "{\"type\":\"COLLECT\",\"method\":\"CASH\",\"amount\":50000}", "id");

        post("/api/admin/shifts/open", admin, "{\"openingCash\":0}").andExpect(status().isForbidden());
        post("/api/admin/shifts/current/close", admin, "{\"countedCash\":0}").andExpect(status().isForbidden());

        get("/api/admin/shifts/current", admin).andExpect(status().isNoContent());
        get("/api/admin/shifts", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/shifts/" + shiftId, admin).andExpect(status().isOk());
        get("/api/admin/receipts", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/receipts/" + receiptId, admin).andExpect(status().isOk());
        post("/api/admin/receipts/" + receiptId + "/cancel", admin, "{\"reason\":\"Nham don\"}")
                .andExpect(status().isOk());
    }

    @Test
    void adminViewsCustomersWithoutCareActions() throws Exception {
        createId("/api/admin/orders", withQuote(counterOrderJson(false)), "orderId");
        ResultActions created = post("/api/admin/customer-profiles/0987654321/notes", sale,
                "{\"content\":\"Goi lai\"}");
        created.andExpect(status().isOk());
        int noteId = readJson(created).get("id").asInt();

        post("/api/admin/customer-profiles/0987654321/notes", admin, "{\"content\":\"x\"}")
                .andExpect(status().isForbidden());
        patch("/api/admin/customer-notes/" + noteId, admin, "{\"done\":true}")
                .andExpect(status().isForbidden());

        get("/api/admin/customer-profiles", admin).andExpect(status().isOk());
        get("/api/admin/customer-profiles/0987654321", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notes.length()").value(1));
        get("/api/admin/customer-follow-ups", admin).andExpect(status().isOk());
    }

    @Test
    void adminCannotUsePcBuilder() throws Exception {
        int buildId = createId("/api/admin/pc-builds", buildJson(), "id");

        get("/api/admin/pc-builder/slots", admin).andExpect(status().isForbidden());
        get("/api/admin/pc-builder/parts?slot=CPU", admin).andExpect(status().isForbidden());
        post("/api/admin/pc-builder/check", admin, "{\"items\":[]}").andExpect(status().isForbidden());
        get("/api/admin/pc-builds", admin).andExpect(status().isForbidden());
        get("/api/admin/pc-builds/" + buildId, admin).andExpect(status().isForbidden());
        post("/api/admin/pc-builds", admin, buildJson()).andExpect(status().isForbidden());
        put("/api/admin/pc-builds/" + buildId, admin, buildJson()).andExpect(status().isForbidden());
        delete("/api/admin/pc-builds/" + buildId, admin).andExpect(status().isForbidden());
    }

    @Test
    void adminOnlyViewsAssemblyJobs() throws Exception {
        int orderId = createId("/api/admin/orders", withQuote(counterOrderJson(true)), "orderId");
        String url = "/api/tech/jobs/" + orderId;

        post(url + "/claim", admin, null).andExpect(status().isForbidden());
        post(url + "/start", admin, null).andExpect(status().isForbidden());
        post(url + "/finish", admin, "{\"note\":\"x\"}").andExpect(status().isForbidden());
        post(url + "/report-issue", admin, "{\"orderDetailId\":1,\"quantity\":1,\"note\":\"x\"}")
                .andExpect(status().isForbidden());

        ResultActions jobs = get("/api/tech/jobs", admin);
        jobs.andExpect(status().isOk());
        assertEquals(1, readJson(jobs).size());
        assertTrue(readJson(jobs).get(0).get("assignedTechnicianId").isNull());
        assertEquals("WAITING_ASSEMBLY", orderStatusInDb(orderId));
    }

    @Test
    void adminOnlyViewsWarranties() throws Exception {
        String ticketJson = "{\"productName\":\"Chuot\",\"customerName\":\"Khach\",\"customerPhone\":\"0987654321\","
                + "\"issueDescription\":\"Hong nut\",\"inWarranty\":true,\"overrideReason\":\"Co phieu\"}";
        int ticketId = createId("/api/admin/warranties", ticketJson, "id");

        post("/api/admin/warranties", admin, ticketJson).andExpect(status().isForbidden());
        post("/api/admin/warranties/" + ticketId + "/status", admin, "{\"status\":\"CHECKING\"}")
                .andExpect(status().isForbidden());

        get("/api/admin/warranties", admin).andExpect(status().isOk());
        get("/api/admin/warranties/" + ticketId, admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RECEIVED"));
        get("/api/admin/warranties/lookup?keyword=0987654321", admin).andExpect(status().isOk());
    }

    @Test
    void adminStillSeesOverviewWithStaffFilter() throws Exception {
        get("/api/admin/overview?period=30d", admin).andExpect(status().isOk());
        get("/api/admin/overview?period=30d&staffId=" + sale.getUser_id(), admin).andExpect(status().isOk());
        get("/api/admin/todo", admin).andExpect(status().isOk());
    }
}
