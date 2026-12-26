package Api;

import Model.Category;
import Model.Order;
import Model.Products;
import Model.Users;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AfterDeliveryApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Users admin;
    private Users sale;
    private Users member;
    private Products cpu;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        member = createMember("member@test.com");
        Category category = createCategory("CPU", null);
        cpu = createProduct("Ryzen 5", "CPU-001", category, "1000000", 5);
        cpu.setWarrantyMonths(36);
        cpu = productRepository.save(cpu);
    }

    private JsonNode readJson(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private ResultActions changeStatus(Users user, int orderId, String json) throws Exception {
        return patch("/api/admin/orders/" + orderId + "/status", user, json);
    }

    private int createShippingWebOrder() throws Exception {
        addToCart(member, cpu, 2);
        int orderId = readJson(post("/api/orders", member, orderJson(null)).andExpect(status().isCreated())).get("orderId").asInt();
        changeStatus(sale, orderId, "{\"status\":\"READY\"}").andExpect(status().isOk());
        changeStatus(sale, orderId, "{\"status\":\"SHIPPING\",\"trackingCode\":\"VN1\",\"shippingUnit\":\"GHN\"}").andExpect(status().isOk());
        return orderId;
    }

    private JsonNode orderFromQuote(String lines, String extra) throws Exception {
        String quoteJson = "{\"customerName\":\"Tran Van B\",\"customerPhone\":\"0987654321\",\"lines\":[" + lines + "]}";
        int quoteId = readJson(post("/api/admin/quotes", sale, quoteJson).andExpect(status().isCreated())).get("id").asInt();
        String json = "{\"quoteId\":" + quoteId + ",\"paymentMethod\":\"CASH\",\"pickupAtStore\":true" + extra + "}";
        return readJson(post("/api/admin/orders", sale, json).andExpect(status().isCreated()));
    }

    private String stockLine() {
        return "{\"lineType\":\"STOCK\",\"productId\":" + cpu.getProduct_id() + ",\"quantity\":1}";
    }

    private void pay(int orderId, String amount) throws Exception {
        post("/api/admin/orders/" + orderId + "/receipts", sale,
                "{\"type\":\"COLLECT\",\"method\":\"CASH\",\"amount\":" + amount + "}").andExpect(status().isCreated());
    }

    private void openShift() throws Exception {
        post("/api/admin/shifts/open", sale, "{\"openingCash\":0}").andExpect(status().isCreated());
    }

    private int checkingTicket(String json) throws Exception {
        int id = readJson(post("/api/admin/warranties", sale, json).andExpect(status().isCreated())).get("id").asInt();
        post("/api/admin/warranties/" + id + "/status", sale, "{\"status\":\"CHECKING\"}").andExpect(status().isOk());
        return id;
    }

    private String refundJson(String amount, String method) {
        return "{\"status\":\"DONE\",\"resolution\":\"REFUNDED\",\"refundAmount\":" + amount + ",\"refundMethod\":\"" + method + "\"}";
    }

    @Test
    void failedDeliveryReturnsStockAndNeedsReason() throws Exception {
        int orderId = createShippingWebOrder();
        assertEquals(3, stockOf(cpu));

        changeStatus(sale, orderId, "{\"status\":\"CANCELLED\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(33000));
        assertEquals(3, stockOf(cpu));

        changeStatus(sale, orderId, "{\"status\":\"CANCELLED\",\"note\":\"Khach khong nhan\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.refundDue").value(0));
        assertEquals(5, stockOf(cpu));
    }

    @Test
    void failedDeliveryCanBeSentAgainWithoutTouchingStock() throws Exception {
        int orderId = createShippingWebOrder();

        changeStatus(sale, orderId, "{\"status\":\"READY\",\"trackingCode\":\"VN1\"}").andExpect(status().isBadRequest());
        JsonNode order = readJson(changeStatus(sale, orderId, "{\"status\":\"READY\",\"trackingCode\":\"VN1\",\"note\":\"Khach hen lai\"}")
                .andExpect(status().isOk()));

        assertEquals("READY", order.get("status").asText());
        assertEquals(true, order.get("trackingCode").isNull());
        assertEquals(3, stockOf(cpu));
        changeStatus(sale, orderId, "{\"status\":\"SHIPPING\",\"trackingCode\":\"VN2\",\"shippingUnit\":\"GHN\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trackingCode").value("VN2"));
    }

    @Test
    void customerCannotCancelWhileShipping() throws Exception {
        int orderId = createShippingWebOrder();
        patch("/api/orders/" + orderId + "/cancel", member, null).andExpect(status().isBadRequest());
        assertEquals(3, stockOf(cpu));
    }

    @Test
    void warrantyIsFixedAtSaleTime() throws Exception {
        int orderId = orderFromQuote(stockLine(), "").get("orderId").asInt();
        changeStatus(sale, orderId, "{\"status\":\"DELIVERED\"}").andExpect(status().isOk());
        cpu = productRepository.findById(cpu.getProduct_id()).get();
        cpu.setWarrantyMonths(12);
        productRepository.save(cpu);

        get("/api/admin/warranties/lookup?keyword=0987654321", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].warrantyMonths").value(36));
    }

    @Test
    void webOrderAlsoKeepsWarranty() throws Exception {
        int orderId = createShippingWebOrder();
        changeStatus(sale, orderId, "{\"status\":\"DELIVERED\"}").andExpect(status().isOk());
        cpu = productRepository.findById(cpu.getProduct_id()).get();
        cpu.setWarrantyMonths(12);
        productRepository.save(cpu);

        String code = readJson(get("/api/admin/orders/" + orderId, sale)).get("orderCode").asText();
        get("/api/admin/warranties/lookup?keyword=" + code, sale)
                .andExpect(jsonPath("$[0].warrantyMonths").value(36));
    }

    @Test
    void customLineKeepsWarrantyFromQuote() throws Exception {
        String line = "{\"lineType\":\"CUSTOM\",\"name\":\"Tan nuoc AIO\",\"quantity\":1,\"unitPrice\":2000000,\"warrantyMonths\":24}";
        JsonNode order = orderFromQuote(line, "");
        jdbcTemplate.update("UPDATE orders SET status = 'DELIVERED' WHERE order_id = ?", order.get("orderId").asInt());

        get("/api/admin/warranties/lookup?keyword=0987654321", sale)
                .andExpect(jsonPath("$[0].warrantyMonths").value(24))
                .andExpect(jsonPath("$[0].inWarranty").value(true));
    }

    @Test
    void warrantyRefundCreatesReceiptInShift() throws Exception {
        openShift();
        JsonNode order = orderFromQuote(stockLine(), "");
        int orderId = order.get("orderId").asInt();
        int detailId = order.get("items").get(0).get("orderDetailId").asInt();
        changeStatus(sale, orderId, "{\"status\":\"DELIVERED\"}").andExpect(status().isOk());
        int ticketId = checkingTicket("{\"orderDetailId\":" + detailId + ",\"issueDescription\":\"Loi\"}");
        String url = "/api/admin/warranties/" + ticketId + "/status";

        post(url, sale, refundJson("300000", "CASH")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value(30011));
        pay(orderId, "1000000");
        post(url, sale, "{\"status\":\"DONE\",\"resolution\":\"REFUNDED\",\"refundAmount\":300000}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value(33002));
        post(url, sale, refundJson("300000", "CASH")).andExpect(status().isOk());

        get("/api/admin/shifts/current", sale)
                .andExpect(jsonPath("$.refundTotal").value(300000))
                .andExpect(jsonPath("$.expectedCash").value(700000));
        get("/api/admin/orders/" + orderId, sale)
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.paidAmount").value(700000))
                .andExpect(jsonPath("$.remaining").value(0));
    }

    @Test
    void failedWarrantyRefundLeavesTicketUnchanged() throws Exception {
        int ticketId = checkingTicket("{\"productName\":\"Chuot\",\"customerName\":\"Khach\",\"customerPhone\":\"0912345678\",\"issueDescription\":\"Liet nut\"}");

        post("/api/admin/warranties/" + ticketId + "/status", sale, refundJson("100000", "BANK_TRANSFER"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(33001));

        get("/api/admin/warranties/" + ticketId, sale).andExpect(jsonPath("$.status").value("CHECKING"));
    }

    @Test
    void cancelledPaidOrderIsListedUntilRefunded() throws Exception {
        openShift();
        int orderId = orderFromQuote(stockLine(), ",\"depositAmount\":200000,\"depositMethod\":\"CASH\"").get("orderId").asInt();
        get("/api/admin/todo", sale).andExpect(jsonPath("$.ordersNeedRefund").value(0));

        changeStatus(admin, orderId, "{\"status\":\"CANCELLED\",\"note\":\"Khach doi y\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refundDue").value(200000));
        get("/api/admin/todo", sale).andExpect(jsonPath("$.ordersNeedRefund").value(1));
        get("/api/admin/orders?needRefund=true", sale)
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.items[0].refundDue").value(200000));

        post("/api/admin/orders/" + orderId + "/receipts", sale,
                "{\"type\":\"REFUND\",\"method\":\"CASH\",\"amount\":200000,\"note\":\"Hoan coc\"}").andExpect(status().isCreated());
        get("/api/admin/todo", sale).andExpect(jsonPath("$.ordersNeedRefund").value(0));
        get("/api/admin/orders?needRefund=true", sale).andExpect(jsonPath("$.totalElements").value(0));
        get("/api/admin/orders/" + orderId, sale).andExpect(jsonPath("$.refundDue").value(0));
    }

    @Test
    void cancelledVnpayOrderCanBeRefunded() throws Exception {
        Order order = createOrderWithStatus(member, cpu, 1, Order.Status.READY);
        order.setPaymentMethod(Order.PaymentMethod.VNPAY);
        order.setPaymentStatus(Order.PaymentStatus.PAID);
        orderRepository.save(order);

        changeStatus(sale, order.getOrder_id(), "{\"status\":\"CANCELLED\",\"note\":\"Het hang\"}")
                .andExpect(jsonPath("$.refundDue").value(1000000));
        post("/api/admin/orders/" + order.getOrder_id() + "/receipts", sale,
                "{\"type\":\"REFUND\",\"method\":\"BANK_TRANSFER\",\"amount\":1000000,\"note\":\"Hoan VNPay\"}")
                .andExpect(status().isCreated());

        Order after = orderRepository.findById(order.getOrder_id()).get();
        assertEquals(Order.PaymentStatus.REFUNDED, after.getPaymentStatus());
        assertEquals(0, after.getPaidAmount().compareTo(BigDecimal.ZERO));
    }
}
