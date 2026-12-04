package Api;

import Model.Category;
import Model.OrderDetail;
import Model.Products;
import Model.Users;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AssemblyApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Users admin;
    private Users sale;
    private Users tech;
    private Users tech2;
    private Users member;
    private Products cpu;
    private Products ram;
    private Products gpu;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        tech = createUser("tech@test.com", Users.Role.TECHNICIAN);
        tech2 = createUser("tech2@test.com", Users.Role.TECHNICIAN);
        member = createMember("member@test.com");
        Category category = createCategory("Linh kien", null);
        cpu = createProduct("Ryzen 5", "CPU-001", category, "100000", 5);
        ram = createProduct("RAM 16GB", "RAM-001", category, "50000", 5);
        gpu = createProduct("RTX 4060", "GPU-001", category, "300000", 0);
    }

    private String stockLine(Products product, int quantity) {
        return "{\"lineType\":\"STOCK\",\"productId\":" + product.getProduct_id()
                + ",\"quantity\":" + quantity + ",\"spec\":\"Spec " + product.getSku() + "\"}";
    }

    private String counterOrder(String lines, boolean needsAssembly) {
        return "{\"customerName\":\"Khach Lap May\",\"customerPhone\":\"0987654321\","
                + "\"paymentMethod\":\"CASH\",\"pickupAtStore\":true,\"shippingFee\":0,"
                + "\"depositAmount\":0,\"needsAssembly\":" + needsAssembly + ",\"lines\":[" + lines + "]}";
    }

    private JsonNode readJson(ResultActions result) throws Exception {
        MvcResult mvcResult = result.andReturn();
        return objectMapper.readTree(mvcResult.getResponse().getContentAsString());
    }

    private int createOrder(String lines, boolean needsAssembly) throws Exception {
        ResultActions result = post("/api/admin/orders", sale, withQuote(counterOrder(lines, needsAssembly)));
        result.andExpect(status().isCreated());
        return readJson(result).get("orderId").asInt();
    }

    private String jobUrl(int orderId, String action) {
        return "/api/tech/jobs/" + orderId + "/" + action;
    }

    private String orderStatusInDb(int orderId) {
        return jdbcTemplate.queryForObject("SELECT status FROM orders WHERE order_id = ?", String.class, orderId);
    }

    private int countHistory(int orderId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM order_status_history WHERE order_id = ?", Integer.class, orderId);
        return count;
    }

    private int countMovements(Products product) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM stock_movement WHERE product_id = ?", Integer.class, product.getProduct_id());
        return count;
    }

    private JsonNode listJobs(Users user) throws Exception {
        ResultActions result = get("/api/tech/jobs", user);
        result.andExpect(status().isOk());
        return readJson(result);
    }

    private JsonNode findJob(JsonNode jobs, int orderId) {
        for (int i = 0; i < jobs.size(); i++) {
            if (jobs.get(i).get("orderId").asInt() == orderId) {
                return jobs.get(i);
            }
        }
        return null;
    }

    private int firstDetailId(int orderId) {
        List<OrderDetail> details = orderDetailRepository.findAll();
        for (OrderDetail detail : details) {
            if (detail.getOrder().getOrder_id() == orderId) {
                return detail.getOrderDetail_id();
            }
        }
        return -1;
    }

    private int reportIssue(int orderId) throws Exception {
        post(jobUrl(orderId, "claim"), tech, null).andExpect(status().isOk());
        post(jobUrl(orderId, "start"), tech, null).andExpect(status().isOk());
        int detailId = firstDetailId(orderId);
        String body = "{\"orderDetailId\":" + detailId + ",\"quantity\":1,\"note\":\"CPU chet chan\"}";
        ResultActions result = post(jobUrl(orderId, "report-issue"), tech, body);
        result.andExpect(status().isOk());
        return detailId;
    }

    @Test
    void technicianSeesOnlyAssemblyJobsWithoutPrices() throws Exception {
        int assemblyOrder = createOrder(stockLine(cpu, 1) + "," + stockLine(ram, 2), true);
        int plainOrder = createOrder(stockLine(cpu, 1), false);
        int waitingStockOrder = createOrder(stockLine(gpu, 1), true);

        ResultActions result = get("/api/tech/jobs", tech);
        result.andExpect(status().isOk());
        String body = result.andReturn().getResponse().getContentAsString();
        JsonNode jobs = objectMapper.readTree(body);

        assertEquals(1, jobs.size());
        JsonNode job = jobs.get(0);
        assertEquals(assemblyOrder, job.get("orderId").asInt());
        assertEquals("WAITING_ASSEMBLY", job.get("status").asText());
        assertEquals("Khach Lap May", job.get("customerName").asText());
        assertTrue(job.get("assignedTechnicianId").isNull());
        assertNotNull(job.get("orderCode").asText());
        assertNotNull(job.get("createdAt"));
        assertEquals(2, job.get("lines").size());
        JsonNode line = job.get("lines").get(0);
        assertEquals("Ryzen 5", line.get("name").asText());
        assertEquals("Spec CPU-001", line.get("spec").asText());
        assertEquals(1, line.get("quantity").asInt());
        assertEquals("STOCK", line.get("lineType").asText());
        assertEquals("RESERVED", line.get("fulfillment").asText());
        assertTrue(line.get("orderDetailId").asInt() > 0);
        assertFalse(body.toLowerCase().contains("price"));
        assertFalse(body.toLowerCase().contains("total"));
        assertEquals(null, findJob(jobs, plainOrder));
        assertEquals(null, findJob(jobs, waitingStockOrder));

        get("/api/tech/jobs", member).andExpect(status().isForbidden());
        get("/api/tech/jobs", null).andExpect(status().isUnauthorized());
        assertEquals(1, listJobs(admin).size());
    }

    @Test
    void claimOnlyOnce() throws Exception {
        int orderId = createOrder(stockLine(cpu, 1), true);

        ResultActions result = post(jobUrl(orderId, "claim"), tech, null);
        result.andExpect(status().isOk());
        JsonNode job = readJson(result);
        assertEquals(tech.getUser_id(), job.get("assignedTechnicianId").asInt());
        assertEquals("User tech@test.com", job.get("assignedTechnicianName").asText());
        assertEquals("WAITING_ASSEMBLY", job.get("status").asText());

        post(jobUrl(orderId, "claim"), tech2, null).andExpect(status().isConflict());
        post(jobUrl(orderId, "claim"), tech, null).andExpect(status().isConflict());
        post(jobUrl(99999, "claim"), tech, null).andExpect(status().isNotFound());
        post(jobUrl(orderId, "claim"), member, null).andExpect(status().isForbidden());

        int plainOrder = createOrder(stockLine(cpu, 1), false);
        post(jobUrl(plainOrder, "claim"), tech, null).andExpect(status().isConflict());
    }

    @Test
    void startThenFinishMovesToReady() throws Exception {
        int orderId = createOrder(stockLine(cpu, 1), true);
        int historyBefore = countHistory(orderId);

        post(jobUrl(orderId, "start"), tech, null).andExpect(status().isForbidden());
        post(jobUrl(orderId, "claim"), tech, null).andExpect(status().isOk());
        post(jobUrl(orderId, "start"), tech2, null).andExpect(status().isForbidden());
        post(jobUrl(orderId, "finish"), tech, "{\"note\":\"Xong\"}").andExpect(status().isConflict());

        ResultActions started = post(jobUrl(orderId, "start"), tech, null);
        started.andExpect(status().isOk());
        JsonNode startedJob = readJson(started);
        assertEquals("ASSEMBLING", startedJob.get("status").asText());
        assertFalse(startedJob.get("assemblyStartedAt").isNull());
        post(jobUrl(orderId, "start"), tech, null).andExpect(status().isConflict());

        ResultActions finished = post(jobUrl(orderId, "finish"), tech, "{\"note\":\"Da lap va test 2 tieng\"}");
        finished.andExpect(status().isOk());
        JsonNode finishedJob = readJson(finished);
        assertEquals("READY", finishedJob.get("status").asText());
        assertEquals("Da lap va test 2 tieng", finishedJob.get("assemblyNote").asText());
        assertFalse(finishedJob.get("assemblyFinishedAt").isNull());

        assertEquals("READY", orderStatusInDb(orderId));
        assertEquals(historyBefore + 2, countHistory(orderId));
        assertEquals(0, listJobs(tech).size());
    }

    @Test
    void finishRequiresNote() throws Exception {
        int orderId = createOrder(stockLine(cpu, 1), true);
        post(jobUrl(orderId, "claim"), tech, null).andExpect(status().isOk());
        post(jobUrl(orderId, "start"), tech, null).andExpect(status().isOk());

        post(jobUrl(orderId, "finish"), tech, "{\"note\":\"   \"}").andExpect(status().isBadRequest());
        post(jobUrl(orderId, "finish"), tech, "{}").andExpect(status().isBadRequest());
        assertEquals("ASSEMBLING", orderStatusInDb(orderId));

        post(jobUrl(orderId, "finish"), admin, "{\"note\":\"Admin xac nhan\"}").andExpect(status().isForbidden());
        assertEquals("ASSEMBLING", orderStatusInDb(orderId));
        post(jobUrl(orderId, "finish"), tech, "{\"note\":\"Tho xac nhan\"}").andExpect(status().isOk());
        assertEquals("READY", orderStatusInDb(orderId));
    }

    @Test
    void reportIssueCreatesReplacementLineAndKeepsStock() throws Exception {
        int orderId = createOrder(stockLine(cpu, 2), true);
        assertEquals(3, stockOf(cpu));
        int movementsBefore = countMovements(cpu);

        post(jobUrl(orderId, "claim"), tech, null).andExpect(status().isOk());
        post(jobUrl(orderId, "start"), tech, null).andExpect(status().isOk());
        int detailId = firstDetailId(orderId);

        post(jobUrl(orderId, "report-issue"), tech,
                "{\"orderDetailId\":" + detailId + ",\"quantity\":3,\"note\":\"Loi\"}")
                .andExpect(status().isBadRequest());
        post(jobUrl(orderId, "report-issue"), tech,
                "{\"orderDetailId\":" + detailId + ",\"quantity\":1,\"note\":\" \"}")
                .andExpect(status().isBadRequest());
        post(jobUrl(orderId, "report-issue"), tech2,
                "{\"orderDetailId\":" + detailId + ",\"quantity\":1,\"note\":\"Loi\"}")
                .andExpect(status().isForbidden());

        ResultActions result = post(jobUrl(orderId, "report-issue"), tech,
                "{\"orderDetailId\":" + detailId + ",\"quantity\":1,\"note\":\"CPU chet chan\"}");
        result.andExpect(status().isOk());
        JsonNode job = readJson(result);
        assertEquals("WAITING_STOCK", job.get("status").asText());
        assertEquals(tech.getUser_id(), job.get("assignedTechnicianId").asInt());
        assertEquals(2, job.get("lines").size());
        JsonNode replacement = job.get("lines").get(1);
        assertEquals("Ryzen 5", replacement.get("name").asText());
        assertEquals("Spec CPU-001", replacement.get("spec").asText());
        assertEquals(1, replacement.get("quantity").asInt());
        assertEquals("STOCK", replacement.get("lineType").asText());
        assertEquals("TO_ORDER", replacement.get("fulfillment").asText());

        OrderDetail saved = orderDetailRepository.findById(replacement.get("orderDetailId").asInt()).get();
        assertEquals(0, saved.getPrice().compareTo(BigDecimal.ZERO));
        assertEquals(cpu.getProduct_id(), saved.getProduct().getProduct_id());

        assertEquals(3, stockOf(cpu));
        assertEquals(movementsBefore, countMovements(cpu));
        assertEquals("WAITING_STOCK", orderStatusInDb(orderId));

        ResultActions procurements = get("/api/admin/procurements?orderId=" + orderId, sale);
        procurements.andExpect(status().isOk());
        JsonNode items = readJson(procurements).get("items");
        assertEquals(1, items.size());
        assertEquals("NEED_ORDER", items.get(0).get("status").asText());
        assertEquals(1, items.get(0).get("quantity").asInt());

        JsonNode jobs = listJobs(tech);
        assertNotNull(findJob(jobs, orderId));

        Integer lastNoteCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM order_status_history WHERE order_id = ? AND to_status = 'WAITING_STOCK'"
                        + " AND note LIKE '%CPU chet chan%'", Integer.class, orderId);
        assertEquals(1, lastNoteCount);
    }

    @Test
    void replacementArrivalReturnsToWaitingAssemblyWithSameTechnician() throws Exception {
        int orderId = createOrder(stockLine(cpu, 1), true);
        reportIssue(orderId);
        int stockBefore = stockOf(cpu);

        ResultActions procurements = get("/api/admin/procurements?orderId=" + orderId, sale);
        int itemId = readJson(procurements).get("items").get(0).get("id").asInt();
        post("/api/admin/procurements/" + itemId + "/arrive", sale, null).andExpect(status().isOk());

        assertEquals("WAITING_ASSEMBLY", orderStatusInDb(orderId));
        assertEquals(stockBefore, stockOf(cpu));
        JsonNode job = findJob(listJobs(tech), orderId);
        assertNotNull(job);
        assertEquals("WAITING_ASSEMBLY", job.get("status").asText());
        assertEquals(tech.getUser_id(), job.get("assignedTechnicianId").asInt());
        assertEquals("ARRIVED", job.get("lines").get(1).get("fulfillment").asText());

        post(jobUrl(orderId, "claim"), tech2, null).andExpect(status().isConflict());
        post(jobUrl(orderId, "start"), tech, null).andExpect(status().isOk());
        assertEquals("ASSEMBLING", orderStatusInDb(orderId));
    }

    @Test
    void saleCanViewButNotClaim() throws Exception {
        int orderId = createOrder(stockLine(cpu, 1), true);

        assertEquals(1, listJobs(sale).size());
        post(jobUrl(orderId, "claim"), sale, null).andExpect(status().isForbidden());
        post(jobUrl(orderId, "start"), sale, null).andExpect(status().isForbidden());
        post(jobUrl(orderId, "finish"), sale, "{\"note\":\"x\"}").andExpect(status().isForbidden());

        assertEquals(1, listJobs(admin).size());
        post(jobUrl(orderId, "claim"), admin, null).andExpect(status().isForbidden());
        assertTrue(listJobs(admin).get(0).get("assignedTechnicianId").isNull());
        assertEquals("WAITING_ASSEMBLY", orderStatusInDb(orderId));
    }
}
