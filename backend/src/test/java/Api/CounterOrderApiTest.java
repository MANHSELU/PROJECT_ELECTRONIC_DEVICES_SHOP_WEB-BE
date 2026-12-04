package Api;

import Model.Category;
import Model.Order;
import Model.Products;
import Model.Users;
import Services.order.OrderExpirationService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CounterOrderApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private OrderExpirationService orderExpirationService;

    private Users admin;
    private Users sale;
    private Users tech;
    private Users member;
    private Category category;
    private Products cpu;
    private Products ram;
    private Products gpu;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        tech = createUser("tech@test.com", Users.Role.TECHNICIAN);
        member = createMember("member@test.com");
        category = createCategory("Linh kien", null);
        cpu = createProduct("Ryzen 5", "CPU-001", category, "100000", 5);
        addPriceTier(cpu, 2, "90000");
        ram = createProduct("RAM 16GB", "RAM-001", category, "50000", 1);
        gpu = createProduct("RTX 4060", "GPU-001", category, "300000", 0);
    }

    private String stockLine(Products product, int quantity, String unitPrice) {
        return "{\"lineType\":\"STOCK\",\"productId\":" + product.getProduct_id()
                + ",\"quantity\":" + quantity + ",\"unitPrice\":" + unitPrice + "}";
    }

    private String customLine(int quantity, String unitPrice) {
        return "{\"lineType\":\"CUSTOM\",\"name\":\"Tan nuoc AIO 360\",\"spec\":\"ARGB, 3 quat\","
                + "\"quantity\":" + quantity + ",\"unitPrice\":" + unitPrice + "}";
    }

    private String walkInOrder(String lines, boolean needsAssembly, String extra) {
        String json = "{\"customerName\":\"Khach Vang Lai\",\"customerPhone\":\"0987654321\","
                + "\"paymentMethod\":\"CASH\",\"pickupAtStore\":true,\"shippingFee\":0,"
                + "\"depositAmount\":0,\"needsAssembly\":" + needsAssembly + ",\"note\":\"Khach den lay\"";
        if (extra != null) {
            json = json + "," + extra;
        }
        return json + ",\"lines\":[" + lines + "]}";
    }

    private JsonNode readJson(ResultActions result) throws Exception {
        MvcResult mvcResult = result.andReturn();
        return objectMapper.readTree(mvcResult.getResponse().getContentAsString());
    }

    private JsonNode createCounterOrder(Users user, String json) throws Exception {
        ResultActions result = post("/api/admin/orders", user, withQuote(json));
        result.andExpect(status().isCreated());
        return readJson(result);
    }

    private JsonNode listProcurements(String query) throws Exception {
        ResultActions result = get("/api/admin/procurements" + query, sale);
        result.andExpect(status().isOk());
        return readJson(result);
    }

    private int countMovements(Products product, String type) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM stock_movement WHERE product_id = ? AND movement_type = ?",
                Integer.class, product.getProduct_id(), type);
        return count;
    }

    private String orderStatusInDb(int orderId) {
        return jdbcTemplate.queryForObject("SELECT status FROM orders WHERE order_id = ?", String.class, orderId);
    }

    private String orderFor(int quoteId, String extra) {
        return "{\"quoteId\":" + quoteId + "," + extra + "}";
    }

    @Test
    void orderNeedsQuote() throws Exception {
        post("/api/admin/orders", sale, walkInOrder(stockLine(cpu, 1, "95000"), false, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(31001));
    }

    @Test
    void orderUsesQuoteLinesNotRequestLines() throws Exception {
        int quoteId = createQuoteId();
        JsonNode order = createCounterOrder(sale, "{\"quoteId\":" + quoteId + ",\"paymentMethod\":\"CASH\",\"pickupAtStore\":true,"
                + "\"customerName\":\"Nguoi Khac\",\"lines\":[" + stockLine(cpu, 3, "1") + "]}");

        assertEquals("Tran Van B", order.get("customerName").asText());
        assertEquals(1, order.get("items").size());
        assertEquals(1, order.get("items").get(0).get("quantity").asInt());
        assertEquals(0, order.get("totalPrice").decimalValue().compareTo(new BigDecimal("100000")));
    }

    @Test
    void quoteWithoutPhoneCannotBeOrdered() throws Exception {
        int quoteId = createQuoteId();
        jdbcTemplate.update("UPDATE quote SET customer_phone = NULL WHERE quote_id = ?", quoteId);

        post("/api/admin/orders", sale, orderFor(quoteId, "\"paymentMethod\":\"CASH\",\"pickupAtStore\":true"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(4002));
    }

    @Test
    void pickupRefusesShippingFeeAndCod() throws Exception {
        int quoteId = createQuoteId();

        post("/api/admin/orders", sale, orderFor(quoteId, "\"paymentMethod\":\"CASH\",\"pickupAtStore\":true,\"shippingFee\":30000"))
                .andExpect(jsonPath("$.code").value(31002));
        post("/api/admin/orders", sale, orderFor(quoteId, "\"paymentMethod\":\"COD\",\"pickupAtStore\":true"))
                .andExpect(jsonPath("$.code").value(31002));
    }

    @Test
    void deliveryRefusesCashAndShortAddress() throws Exception {
        int quoteId = createQuoteId();
        String delivery = "\"pickupAtStore\":false,\"shippingAddress\":";

        post("/api/admin/orders", sale, orderFor(quoteId, "\"paymentMethod\":\"CASH\"," + delivery + "\"12 Le Loi, Quan 1\""))
                .andExpect(jsonPath("$.code").value(31002));
        post("/api/admin/orders", sale, orderFor(quoteId, "\"paymentMethod\":\"COD\"," + delivery + "\"abc\""))
                .andExpect(jsonPath("$.code").value(31000));
        post("/api/admin/orders", sale, orderFor(quoteId, "\"paymentMethod\":\"COD\"," + delivery
                + "\"12 Le Loi, Quan 1\",\"shippingFee\":10000001"))
                .andExpect(jsonPath("$.code").value(31000));
        assertEquals(0L, orderRepository.count());
    }

    @Test
    void tooLongTextIsBadRequestNotServerError() throws Exception {
        post("/api/admin/suppliers", sale, "{\"name\":\"" + "n".repeat(201) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(31000));
    }

    @Test
    void counterOrderWithEnoughStockStartsReady() throws Exception {
        JsonNode order = createCounterOrder(sale, walkInOrder(stockLine(cpu, 2, "95000"), false, null));

        assertEquals("READY", order.get("status").asText());
        assertEquals("STAFF", order.get("source").asText());
        assertEquals("CASH", order.get("paymentMethod").asText());
        assertEquals("UNPAID", order.get("paymentStatus").asText());
        assertEquals("Khach Vang Lai", order.get("customerName").asText());
        assertEquals("0987654321", order.get("customerPhone").asText());
        assertTrue(order.get("pickupAtStore").asBoolean());
        assertFalse(order.get("needsAssembly").asBoolean());
        assertEquals("Khach den lay", order.get("note").asText());
        assertEquals("User sale@test.com", order.get("createdByName").asText());
        assertEquals(0, order.get("totalPrice").decimalValue().compareTo(new BigDecimal("190000")));
        assertEquals(0, order.get("remaining").decimalValue().compareTo(new BigDecimal("190000")));
        assertEquals(1, order.get("items").size());
        JsonNode item = order.get("items").get(0);
        assertEquals("STOCK", item.get("lineType").asText());
        assertEquals("RESERVED", item.get("fulfillment").asText());
        assertEquals("Ryzen 5", item.get("name").asText());
        assertEquals(0, item.get("price").decimalValue().compareTo(new BigDecimal("95000")));
        assertEquals(1, order.get("history").size());
        assertEquals("PENDING", order.get("history").get(0).get("fromStatus").asText());
        assertEquals("READY", order.get("history").get(0).get("toStatus").asText());
        assertEquals("Tạo đơn tại quầy", order.get("history").get(0).get("note").asText());

        assertEquals(3, stockOf(cpu));
        assertEquals(1, countMovements(cpu, "SALE"));

        post("/api/admin/orders", tech, walkInOrder(stockLine(cpu, 1, "95000"), false, null))
                .andExpect(status().isForbidden());
        post("/api/admin/orders", member, walkInOrder(stockLine(cpu, 1, "95000"), false, null))
                .andExpect(status().isForbidden());
        post("/api/admin/orders", sale, walkInOrder(stockLine(cpu, 1, "95000"), false,
                "\"paymentMethod\":\"VNPAY\"")).andExpect(status().isBadRequest());
        post("/api/admin/orders", sale, withQuote("{\"customerName\":\"An\",\"customerPhone\":\"0987654321\","
                + "\"paymentMethod\":\"COD\",\"pickupAtStore\":false,\"lines\":[" + stockLine(cpu, 1, "95000") + "]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(23005));
        assertEquals(3, stockOf(cpu));
    }

    @Test
    void counterOrderNeedingAssemblyStartsWaitingAssembly() throws Exception {
        String json = "{\"customerId\":" + member.getUser_id() + ",\"paymentMethod\":\"COD\",\"pickupAtStore\":false,"
                + "\"shippingAddress\":\"5 Nguyen Hue\",\"shippingFee\":30000,\"depositAmount\":100000,\"depositMethod\":\"BANK_TRANSFER\","
                + "\"needsAssembly\":true,\"lines\":[" + stockLine(cpu, 1, "100000") + "," + stockLine(ram, 1, "50000") + "]}";
        JsonNode order = createCounterOrder(sale, json);

        assertEquals("WAITING_ASSEMBLY", order.get("status").asText());
        assertEquals("User member@test.com", order.get("customerName").asText());
        assertEquals("0900000000", order.get("customerPhone").asText());
        assertEquals("5 Nguyen Hue", order.get("shippingAddress").asText());
        assertEquals(0, order.get("totalPrice").decimalValue().compareTo(new BigDecimal("180000")));
        assertEquals(0, order.get("depositAmount").decimalValue().compareTo(new BigDecimal("100000")));
        assertEquals(0, order.get("remaining").decimalValue().compareTo(new BigDecimal("80000")));
        assertEquals(4, stockOf(cpu));
        assertEquals(0, stockOf(ram));

        get("/api/orders/" + order.get("orderId").asInt(), member)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.source").value("STAFF"))
                .andExpect(jsonPath("$.needsAssembly").value(true));

        get("/api/admin/todo", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assemblyQueue").value(1))
                .andExpect(jsonPath("$.webOrdersPending").value(0))
                .andExpect(jsonPath("$.ordersWaitingStock").value(0))
                .andExpect(jsonPath("$.procurementsOpen").value(0))
                .andExpect(jsonPath("$.ordersReady").value(0));
        get("/api/admin/todo", tech).andExpect(status().isForbidden());

        String tooMuchDeposit = "{\"customerId\":" + member.getUser_id() + ",\"paymentMethod\":\"CASH\","
                + "\"pickupAtStore\":true,\"depositAmount\":999999,\"lines\":[" + stockLine(cpu, 1, "100000") + "]}";
        post("/api/admin/orders", sale, withQuote(tooMuchDeposit))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(23006));
    }

    @Test
    void counterOrderSplitsShortageIntoToOrderLine() throws Exception {
        JsonNode order = createCounterOrder(sale, walkInOrder(stockLine(ram, 3, "50000"), false, null));

        assertEquals("WAITING_STOCK", order.get("status").asText());
        assertEquals(0, order.get("totalPrice").decimalValue().compareTo(new BigDecimal("150000")));
        JsonNode items = order.get("items");
        assertEquals(2, items.size());
        assertEquals("RESERVED", items.get(0).get("fulfillment").asText());
        assertEquals(1, items.get(0).get("quantity").asInt());
        assertEquals("TO_ORDER", items.get(1).get("fulfillment").asText());
        assertEquals(2, items.get(1).get("quantity").asInt());
        assertEquals(ram.getProduct_id(), items.get(1).get("productId").asInt());
        assertEquals(0, stockOf(ram));

        JsonNode second = createCounterOrder(sale, walkInOrder(stockLine(ram, 2, "50000"), false, null));
        assertEquals("WAITING_STOCK", second.get("status").asText());
        assertEquals(1, second.get("items").size());
        assertEquals("TO_ORDER", second.get("items").get(0).get("fulfillment").asText());
        assertEquals(0, stockOf(ram));
        assertEquals(1, countMovements(ram, "SALE"));

        JsonNode page = listProcurements("");
        assertEquals(2, page.get("totalElements").asInt());
        JsonNode newest = page.get("items").get(0);
        assertEquals(second.get("orderId").asInt(), newest.get("orderId").asInt());
        assertEquals(2, newest.get("quantity").asInt());
        assertEquals("NEED_ORDER", newest.get("status").asText());
        assertEquals("RAM 16GB", newest.get("name").asText());
        assertEquals(ram.getProduct_id(), newest.get("productId").asInt());

        JsonNode filtered = listProcurements("?orderId=" + order.get("orderId").asInt());
        assertEquals(1, filtered.get("totalElements").asInt());
        assertEquals(2, filtered.get("items").get(0).get("quantity").asInt());

        get("/api/admin/todo", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ordersWaitingStock").value(2))
                .andExpect(jsonPath("$.procurementsOpen").value(2));
        get("/api/admin/procurements", tech).andExpect(status().isForbidden());
    }

    @Test
    void customLineAlwaysToOrder() throws Exception {
        JsonNode order = createCounterOrder(sale, walkInOrder(customLine(1, "2500000"), false, null));

        assertEquals("WAITING_STOCK", order.get("status").asText());
        JsonNode item = order.get("items").get(0);
        assertEquals("CUSTOM", item.get("lineType").asText());
        assertEquals("TO_ORDER", item.get("fulfillment").asText());
        assertTrue(item.get("productId").isNull());
        assertEquals("Tan nuoc AIO 360", item.get("name").asText());
        assertEquals("Tan nuoc AIO 360", item.get("productName").asText());
        assertEquals("ARGB, 3 quat", item.get("spec").asText());
        assertEquals(0, item.get("lineTotal").decimalValue().compareTo(new BigDecimal("2500000")));

        JsonNode page = listProcurements("?status=NEED_ORDER");
        assertEquals(1, page.get("totalElements").asInt());
        assertTrue(page.get("items").get(0).get("productId").isNull());
        assertEquals("Tan nuoc AIO 360", page.get("items").get(0).get("name").asText());

        get("/api/admin/orders/" + order.get("orderId").asInt(), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].name").value("Tan nuoc AIO 360"));
        get("/api/admin/orders?keyword=0987654321", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].source").value("STAFF"))
                .andExpect(jsonPath("$.items[0].customerName").value("Khach Vang Lai"));

        JsonNode withMember = createCounterOrder(sale, "{\"customerId\":" + member.getUser_id()
                + ",\"paymentMethod\":\"BANK_TRANSFER\",\"pickupAtStore\":true,\"lines\":[" + customLine(2, "100") + "]}");
        get("/api/orders/" + withMember.get("orderId").asInt(), member)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].name").value("Tan nuoc AIO 360"))
                .andExpect(jsonPath("$.items[0].lineType").value("CUSTOM"));
    }

    @Test
    void arriveMovesOrderForwardWhenComplete() throws Exception {
        String lines = stockLine(ram, 3, "50000") + "," + customLine(1, "2500000");
        JsonNode order = createCounterOrder(sale, walkInOrder(lines, true, null));
        int orderId = order.get("orderId").asInt();
        assertEquals("WAITING_STOCK", order.get("status").asText());

        JsonNode page = listProcurements("?orderId=" + orderId);
        assertEquals(2, page.get("totalElements").asInt());
        int customItemId = page.get("items").get(0).get("id").asInt();
        int ramItemId = page.get("items").get(1).get("id").asInt();

        patch("/api/admin/procurements/" + ramItemId, sale,
                "{\"status\":\"ORDERED\",\"purchasePrice\":40000,\"expectedDate\":\"2026-12-05\",\"note\":\"Da dat\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ORDERED"))
                .andExpect(jsonPath("$.expectedDate").value("2026-12-05"))
                .andExpect(jsonPath("$.updatedByName").value("User sale@test.com"));
        patch("/api/admin/procurements/" + ramItemId, sale, "{\"status\":\"ARRIVED\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(23012));
        patch("/api/admin/procurements/" + ramItemId, sale, "{\"purchasePrice\":-1}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(23013));

        post("/api/admin/procurements/" + ramItemId + "/arrive", sale, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARRIVED"));
        assertEquals("WAITING_STOCK", orderStatusInDb(orderId));
        assertEquals(0, stockOf(ram));

        post("/api/admin/procurements/" + ramItemId + "/arrive", sale, null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(23011));

        post("/api/admin/procurements/" + customItemId + "/arrive", admin, null)
                .andExpect(status().isOk());
        assertEquals("WAITING_ASSEMBLY", orderStatusInDb(orderId));

        JsonNode detail = readJson(get("/api/admin/orders/" + orderId, sale));
        assertEquals("WAITING_ASSEMBLY", detail.get("status").asText());
        JsonNode items = detail.get("items");
        assertEquals("RESERVED", items.get(0).get("fulfillment").asText());
        assertEquals("ARRIVED", items.get(1).get("fulfillment").asText());
        assertEquals("ARRIVED", items.get(2).get("fulfillment").asText());
        JsonNode history = detail.get("history");
        JsonNode last = history.get(history.size() - 1);
        assertEquals("WAITING_STOCK", last.get("fromStatus").asText());
        assertEquals("WAITING_ASSEMBLY", last.get("toStatus").asText());

        JsonNode open = listProcurements("");
        assertEquals(0, open.get("totalElements").asInt());
        JsonNode arrived = listProcurements("?status=ARRIVED");
        assertEquals(2, arrived.get("totalElements").asInt());

        JsonNode plain = createCounterOrder(sale, walkInOrder(stockLine(gpu, 1, "300000"), false, null));
        JsonNode plainItems = listProcurements("?orderId=" + plain.get("orderId").asInt());
        post("/api/admin/procurements/" + plainItems.get("items").get(0).get("id").asInt() + "/arrive", sale, null)
                .andExpect(status().isOk());
        assertEquals("READY", orderStatusInDb(plain.get("orderId").asInt()));
    }

    @Test
    void arriveCreatesCompletedReceipt() throws Exception {
        Integer supplierId = createSupplier("NCC Phong Vu");
        JsonNode order = createCounterOrder(sale, walkInOrder(stockLine(gpu, 2, "300000"), false, null));
        int orderId = order.get("orderId").asInt();
        JsonNode page = listProcurements("?orderId=" + orderId);
        int itemId = page.get("items").get(0).get("id").asInt();

        patch("/api/admin/procurements/" + itemId, sale,
                "{\"supplierId\":" + supplierId + ",\"purchasePrice\":250000,\"status\":\"ASKED\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplierName").value("NCC Phong Vu"));
        assertEquals(1, listProcurements("?supplierId=" + supplierId).get("totalElements").asInt());

        post("/api/admin/procurements/" + itemId + "/arrive", sale, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.receiptCode").exists());

        Integer receipts = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM stock_receipt WHERE order_id = ? AND status = 'COMPLETED'", Integer.class, orderId);
        assertEquals(1, receipts);
        BigDecimal totalCost = jdbcTemplate.queryForObject(
                "SELECT total_cost FROM stock_receipt WHERE order_id = ?", BigDecimal.class, orderId);
        assertEquals(0, totalCost.compareTo(new BigDecimal("500000")));
        Integer receiptSupplier = jdbcTemplate.queryForObject(
                "SELECT supplier_id FROM stock_receipt WHERE order_id = ?", Integer.class, orderId);
        assertEquals(supplierId, receiptSupplier);
        Integer lineQuantity = jdbcTemplate.queryForObject(
                "SELECT l.quantity FROM stock_receipt_line l JOIN stock_receipt r ON l.receipt_id = r.receipt_id "
                        + "WHERE r.order_id = ?", Integer.class, orderId);
        assertEquals(2, lineQuantity);

        assertEquals(1, countMovements(gpu, "RECEIPT"));
        assertEquals(1, countMovements(gpu, "SALE"));
        assertEquals(0, stockOf(gpu));
        assertEquals("READY", orderStatusInDb(orderId));
    }

    @Test
    void cancelCounterOrderReturnsOnlyReservedStock() throws Exception {
        String lines = stockLine(ram, 3, "50000") + "," + stockLine(gpu, 1, "300000") + "," + customLine(1, "1000");
        JsonNode order = createCounterOrder(sale, walkInOrder(lines, false, null));
        int orderId = order.get("orderId").asInt();
        assertEquals(0, stockOf(ram));

        JsonNode page = listProcurements("?orderId=" + orderId);
        assertEquals(3, page.get("totalElements").asInt());
        int gpuItemId = 0;
        for (JsonNode item : page.get("items")) {
            if ("RTX 4060".equals(item.get("name").asText())) {
                gpuItemId = item.get("id").asInt();
            }
        }
        post("/api/admin/procurements/" + gpuItemId + "/arrive", sale, null).andExpect(status().isOk());
        assertEquals(0, stockOf(gpu));

        patch("/api/admin/orders/" + orderId + "/status", sale, "{\"status\":\"CANCELLED\",\"note\":\"Khach doi y\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        assertEquals(1, stockOf(ram));
        assertEquals(1, stockOf(gpu));
        assertEquals(1, countMovements(ram, "ORDER_CANCEL_RETURN"));
        assertEquals(1, countMovements(gpu, "ORDER_CANCEL_RETURN"));

        JsonNode cancelled = listProcurements("?status=CANCELLED");
        assertEquals(2, cancelled.get("totalElements").asInt());
        JsonNode arrived = listProcurements("?status=ARRIVED");
        assertEquals(1, arrived.get("totalElements").asInt());
        assertEquals(0, listProcurements("").get("totalElements").asInt());

        post("/api/admin/procurements/" + cancelled.get("items").get(0).get("id").asInt() + "/arrive", sale, null)
                .andExpect(status().isConflict());
    }

    @Test
    void memberCannotCancelStaffOrder() throws Exception {
        String json = "{\"customerId\":" + member.getUser_id() + ",\"paymentMethod\":\"CASH\",\"pickupAtStore\":true,"
                + "\"lines\":[" + stockLine(cpu, 1, "100000") + "]}";
        JsonNode order = createCounterOrder(sale, json);
        int orderId = order.get("orderId").asInt();
        jdbcTemplate.update("UPDATE orders SET status = 'PENDING' WHERE order_id = ?", orderId);

        patch("/api/orders/" + orderId + "/cancel", member, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(4004));
        assertEquals("PENDING", orderStatusInDb(orderId));
        assertEquals(4, stockOf(cpu));

        get("/api/orders", member)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].orderId").value(orderId));
    }

    @Test
    void expirationJobIgnoresStaffOrders() throws Exception {
        String json = "{\"customerName\":\"Khach\",\"customerPhone\":\"0987654321\",\"paymentMethod\":\"BANK_TRANSFER\","
                + "\"pickupAtStore\":true,\"lines\":[" + stockLine(cpu, 1, "100000") + "]}";
        JsonNode staffOrder = createCounterOrder(sale, json);
        int staffId = staffOrder.get("orderId").asInt();
        Order webOrder = createOrderWithStatus(member, ram, 1, Order.Status.PENDING);
        jdbcTemplate.update("UPDATE orders SET payment_method = 'BANK_TRANSFER' WHERE order_id = ?", webOrder.getOrder_id());

        LocalDateTime old = LocalDateTime.now().minusDays(3);
        jdbcTemplate.update("UPDATE orders SET status = 'PENDING', created_at = ? WHERE order_id = ?", old, staffId);
        jdbcTemplate.update("UPDATE orders SET created_at = ? WHERE order_id = ?", old, webOrder.getOrder_id());

        orderExpirationService.cancelExpiredOrders();

        assertEquals("PENDING", orderStatusInDb(staffId));
        assertEquals("CANCELLED", orderStatusInDb(webOrder.getOrder_id()));
    }

    @Test
    void orderFromQuoteMarksQuoteOrdered() throws Exception {
        int quoteId = createQuoteId();
        JsonNode order = createCounterOrder(sale, walkInOrder(stockLine(cpu, 1, "99000"), false, "\"quoteId\":" + quoteId));

        assertEquals(quoteId, order.get("quoteId").asInt());
        assertTrue(order.get("quoteCode").asText().startsWith("BG"));
        get("/api/admin/quotes/" + quoteId, sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ORDERED"));
    }

    @Test
    void cannotOrderExpiredOrOrderedQuote() throws Exception {
        int quoteId = createQuoteId();
        createCounterOrder(sale, walkInOrder(stockLine(cpu, 1, "99000"), false, "\"quoteId\":" + quoteId));
        assertEquals(4, stockOf(cpu));

        post("/api/admin/orders", sale, walkInOrder(stockLine(cpu, 1, "99000"), false, "\"quoteId\":" + quoteId))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(22007));
        assertEquals(4, stockOf(cpu));

        int expiredId = createQuoteId();
        jdbcTemplate.update("UPDATE quote SET valid_until = ? WHERE quote_id = ?",
                LocalDateTime.now().minusDays(1), expiredId);
        post("/api/admin/orders", sale, walkInOrder(stockLine(cpu, 1, "99000"), false, "\"quoteId\":" + expiredId))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(22007));
        assertEquals(4, stockOf(cpu));
        Long orders = orderRepository.count();
        assertEquals(1L, orders);
    }

    @Test
    void patchStaffOrderAllowedFieldsOnly() throws Exception {
        JsonNode order = createCounterOrder(sale, walkInOrder(stockLine(cpu, 2, "100000"), false, null));
        int orderId = order.get("orderId").asInt();

        String body = "{\"depositAmount\":50000,\"note\":\"Da coc\",\"paymentMethod\":\"BANK_TRANSFER\","
                + "\"pickupAtStore\":false,\"shippingAddress\":\"9 Tran Hung Dao\","
                + "\"totalPrice\":1,\"status\":\"DELIVERED\",\"customerName\":\"Doi Ten\"}";
        patch("/api/admin/orders/" + orderId, sale, body)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.depositAmount").value(50000))
                .andExpect(jsonPath("$.remaining").value(150000))
                .andExpect(jsonPath("$.note").value("Da coc"))
                .andExpect(jsonPath("$.paymentMethod").value("BANK_TRANSFER"))
                .andExpect(jsonPath("$.pickupAtStore").value(false))
                .andExpect(jsonPath("$.shippingAddress").value("9 Tran Hung Dao"))
                .andExpect(jsonPath("$.totalPrice").value(200000))
                .andExpect(jsonPath("$.status").value("READY"))
                .andExpect(jsonPath("$.customerName").value("Khach Vang Lai"));

        patch("/api/admin/orders/" + orderId, sale, "{\"needsAssembly\":true}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.needsAssembly").value(true))
                .andExpect(jsonPath("$.status").value("WAITING_ASSEMBLY"));

        patch("/api/admin/orders/" + orderId, sale, "{\"paymentMethod\":\"VNPAY\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(23004));
        patch("/api/admin/orders/" + orderId, sale, "{\"depositAmount\":-5}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(23006));
        patch("/api/admin/orders/" + orderId, tech, "{\"note\":\"x\"}")
                .andExpect(status().isForbidden());

        patch("/api/admin/orders/" + orderId + "/payment", sale, "{\"paymentStatus\":\"PAID\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.remaining").value(0));

        Order webOrder = createOrderWithStatus(member, ram, 1, Order.Status.PENDING);
        patch("/api/admin/orders/" + webOrder.getOrder_id(), sale, "{\"note\":\"x\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(23007));
    }

    @Test
    void customerLookupReturnsMembersOnly() throws Exception {
        createMember("nguyen.an@test.com");
        get("/api/admin/customers?keyword=test.com", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].email").value("nguyen.an@test.com"))
                .andExpect(jsonPath("$[0].name").value("User nguyen.an@test.com"))
                .andExpect(jsonPath("$[0].phone").value("0900000000"))
                .andExpect(jsonPath("$[1].id").value(member.getUser_id()));
        get("/api/admin/customers?keyword=sale", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        get("/api/admin/customers?keyword=a", tech).andExpect(status().isForbidden());
    }

    @Test
    void dashboardCountsDeliveredCashOrders() throws Exception {
        JsonNode order = createCounterOrder(sale, walkInOrder(stockLine(cpu, 1, "120000"), false, null));
        int orderId = order.get("orderId").asInt();
        get("/api/admin/dashboard", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totals.totalRevenue").value(0));
        patch("/api/admin/orders/" + orderId + "/status", sale, "{\"status\":\"DELIVERED\"}")
                .andExpect(status().isOk());
        get("/api/admin/dashboard", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totals.totalRevenue").value(120000));
    }

    private Integer createSupplier(String name) throws Exception {
        ResultActions result = post("/api/admin/suppliers", sale, "{\"name\":\"" + name + "\",\"phone\":\"0911111111\"}");
        result.andExpect(status().isCreated());
        return readJson(result).get("id").asInt();
    }

    private int createQuoteId() throws Exception {
        String json = "{\"customerName\":\"Tran Van B\",\"customerPhone\":\"0987654321\",\"lines\":["
                + "{\"lineType\":\"STOCK\",\"productId\":" + cpu.getProduct_id() + ",\"quantity\":1,\"unitPrice\":99000}]}";
        ResultActions result = post("/api/admin/quotes", sale, json);
        result.andExpect(status().isCreated());
        return readJson(result).get("id").asInt();
    }
}
