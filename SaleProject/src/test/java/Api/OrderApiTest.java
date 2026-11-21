package Api;

import Model.Category;
import Model.Order;
import Model.Products;
import Model.Users;
import Repository.product.ShoppingCartRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Test đặt hàng, hủy đơn, admin đổi trạng thái / thanh toán
class OrderApiTest extends ApiTestBase {

    @Autowired
    private ShoppingCartRepository cartRepository;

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
        product = createProduct("ESP32", "ESP-001", category, "100000", 10);
    }

    // Tạo đơn qua API rồi trả về id đơn
    private int createOrderViaApi(Users user, int quantity) throws Exception {
        addToCart(user, product, quantity);
        MvcResult result = post("/api/orders", user, orderJson(null))
                .andExpect(status().isCreated())
                .andReturn();
        return readOrderId(result);
    }

    // Đọc orderId từ JSON trả về (orderId là trường đầu tiên của đơn)
    private int readOrderId(MvcResult result) throws Exception {
        String body = result.getResponse().getContentAsString();
        String idText = body.substring(body.indexOf("\"orderId\":") + 10);
        idText = idText.substring(0, idText.indexOf(","));
        return Integer.parseInt(idText);
    }

    private String statusJson(String status) {
        return "{\"status\":\"" + status + "\"}";
    }

    // Đặt hàng từ giỏ: server tự tính tiền, phí ship 30000 khi dưới ngưỡng, trừ kho, xóa giỏ
    @Test
    void createOrderComputesTotalsAndClearsCart() throws Exception {
        addToCart(member, product, 2);
        post("/api/orders", member, orderJson(null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.paymentStatus").value("UNPAID"))
                .andExpect(jsonPath("$.shippingFee").value(30000))
                .andExpect(jsonPath("$.discountAmount").value(0))
                .andExpect(jsonPath("$.totalPrice").value(230000))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.history.length()").value(1));
        assertEquals(8, stockOf(product));
        assertEquals(0, cartRepository.FindListByUser_Id(member.getUser_id()).size());
    }

    // Tiền hàng đạt 500000 thì miễn phí ship
    @Test
    void freeShippingWhenSubtotalReachesThreshold() throws Exception {
        addToCart(member, product, 5);
        post("/api/orders", member, orderJson(null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.shippingFee").value(0))
                .andExpect(jsonPath("$.totalPrice").value(500000));
    }

    // Đơn dùng giá theo bậc giá
    @Test
    void orderUsesPriceTier() throws Exception {
        addPriceTier(product, 4, "90000");
        addToCart(member, product, 4);
        post("/api/orders", member, orderJson(null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.items[0].price").value(90000))
                .andExpect(jsonPath("$.totalPrice").value(390000));
    }

    // Giỏ trống -> 400
    @Test
    void emptyCartCannotCreateOrder() throws Exception {
        post("/api/orders", member, orderJson(null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(4000));
    }

    // Tồn kho giảm sau khi thêm vào giỏ -> 400 và không có gì thay đổi
    @Test
    void insufficientStockRejectsOrderAndChangesNothing() throws Exception {
        addToCart(member, product, 5);
        product.setQuantity(3);
        productRepository.save(product);
        post("/api/orders", member, orderJson(null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(4001));
        assertEquals(3, stockOf(product));
        assertEquals(1, cartRepository.FindListByUser_Id(member.getUser_id()).size());
        assertEquals(0, orderRepository.count());
    }

    // Giỏ có 2 sản phẩm, sản phẩm thứ 2 thiếu hàng: sản phẩm thứ 1 cũng không bị trừ kho
    @Test
    void failureOnSecondLineRollsBackFirstLine() throws Exception {
        Products second = createProduct("Uno", "ARD-001", product.getCategory(), "50000", 5);
        addToCart(member, product, 2);
        addToCart(member, second, 4);
        second.setQuantity(1);
        productRepository.save(second);
        post("/api/orders", member, orderJson(null)).andExpect(status().isBadRequest());
        assertEquals(10, stockOf(product));
        assertEquals(1, stockOf(second));
        assertEquals(2, cartRepository.FindListByUser_Id(member.getUser_id()).size());
    }

    // Số điện thoại sai -> 400
    @Test
    void invalidPhoneIsRejected() throws Exception {
        addToCart(member, product, 1);
        String json = "{\"receiverName\":\"A\",\"receiverPhone\":\"12345\","
                + "\"shippingAddress\":\"Hanoi\",\"paymentMethod\":\"COD\"}";
        post("/api/orders", member, json)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(4002));
        assertEquals(10, stockOf(product));
    }

    // Thiếu tên người nhận hoặc phương thức thanh toán -> 400
    @Test
    void missingReceiverInfoIsRejected() throws Exception {
        addToCart(member, product, 1);
        String noName = "{\"receiverPhone\":\"0912345678\",\"shippingAddress\":\"Hanoi\",\"paymentMethod\":\"COD\"}";
        post("/api/orders", member, noName).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(4006));
        String noPayment = "{\"receiverName\":\"A\",\"receiverPhone\":\"0912345678\",\"shippingAddress\":\"Hanoi\"}";
        post("/api/orders", member, noPayment).andExpect(status().isBadRequest());
    }

    // Tài khoản bị khóa không đặt hàng được
    @Test
    void bannedMemberCannotOrder() throws Exception {
        addToCart(member, product, 1);
        member.setStatus(Users.Status.BANNED);
        userRepository.save(member);
        post("/api/orders", member, orderJson(null)).andExpect(status().isBadRequest());
    }

    // Hủy đơn PENDING: trạng thái CANCELLED và hoàn lại kho
    @Test
    void cancelRestoresStock() throws Exception {
        int orderId = createOrderViaApi(member, 3);
        assertEquals(7, stockOf(product));
        patch("/api/orders/" + orderId + "/cancel", member, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
        assertEquals(10, stockOf(product));
    }

    // Hủy hai lần -> lần 2 bị từ chối và kho không hoàn thêm
    @Test
    void cannotCancelTwice() throws Exception {
        int orderId = createOrderViaApi(member, 3);
        patch("/api/orders/" + orderId + "/cancel", member, null).andExpect(status().isOk());
        patch("/api/orders/" + orderId + "/cancel", member, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(4004));
        assertEquals(10, stockOf(product));
    }

    // Đơn đã xác nhận thì member không hủy được
    @Test
    void cannotCancelAfterConfirmed() throws Exception {
        int orderId = createOrderViaApi(member, 1);
        patch("/api/admin/orders/" + orderId + "/status", admin, statusJson("CONFIRMED")).andExpect(status().isOk());
        patch("/api/orders/" + orderId + "/cancel", member, null).andExpect(status().isBadRequest());
    }

    // Chuỗi trạng thái hợp lệ PENDING -> CONFIRMED -> SHIPPING -> DELIVERED
    @Test
    void adminCanMoveOrderThroughValidChain() throws Exception {
        int orderId = createOrderViaApi(member, 1);
        patch("/api/admin/orders/" + orderId + "/status", admin, statusJson("CONFIRMED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
        patch("/api/admin/orders/" + orderId + "/status", admin,
                "{\"status\":\"SHIPPING\",\"trackingCode\":\"VN123\",\"shippingUnit\":\"GHN\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHIPPING"))
                .andExpect(jsonPath("$.trackingCode").value("VN123"))
                .andExpect(jsonPath("$.shippingUnit").value("GHN"));
        patch("/api/admin/orders/" + orderId + "/status", admin, statusJson("DELIVERED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"))
                .andExpect(jsonPath("$.history.length()").value(4));
    }

    // Nhảy cóc trạng thái -> 400
    @Test
    void invalidStatusJumpReturns400() throws Exception {
        int orderId = createOrderViaApi(member, 1);
        patch("/api/admin/orders/" + orderId + "/status", admin, statusJson("DELIVERED"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(4005));
        patch("/api/admin/orders/" + orderId + "/status", admin, statusJson("SHIPPING"))
                .andExpect(status().isBadRequest());
    }

    // Đơn đã giao không đổi tiếp được
    @Test
    void deliveredOrderCannotChangeStatus() throws Exception {
        Order order = createOrderWithStatus(member, product, 1, Order.Status.DELIVERED);
        patch("/api/admin/orders/" + order.getOrder_id() + "/status", admin, statusJson("CANCELLED"))
                .andExpect(status().isBadRequest());
    }

    // Admin hủy đơn cũng hoàn kho
    @Test
    void adminCancelRestoresStock() throws Exception {
        int orderId = createOrderViaApi(member, 4);
        assertEquals(6, stockOf(product));
        patch("/api/admin/orders/" + orderId + "/status", admin,
                "{\"status\":\"CANCELLED\",\"note\":\"Het hang\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
        assertEquals(10, stockOf(product));
    }

    // Admin đánh dấu đã thanh toán
    @Test
    void adminCanMarkOrderPaid() throws Exception {
        int orderId = createOrderViaApi(member, 1);
        patch("/api/admin/orders/" + orderId + "/payment", admin, "{\"paymentStatus\":\"PAID\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));
    }

    // Đơn đã hủy thì không đánh dấu PAID được
    @Test
    void cancelledOrderCannotBeMarkedPaid() throws Exception {
        int orderId = createOrderViaApi(member, 1);
        patch("/api/orders/" + orderId + "/cancel", member, null).andExpect(status().isOk());
        patch("/api/admin/orders/" + orderId + "/payment", admin, "{\"paymentStatus\":\"PAID\"}")
                .andExpect(status().isBadRequest());
    }

    // Member chỉ thấy đơn của mình trong danh sách
    @Test
    void memberListContainsOnlyOwnOrders() throws Exception {
        createOrderViaApi(member, 1);
        createOrderViaApi(other, 1);
        get("/api/orders", member)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    // Xem / hủy đơn của người khác -> 404
    @Test
    void otherMembersOrderReturns404() throws Exception {
        int orderId = createOrderViaApi(member, 1);
        get("/api/orders/" + orderId, other).andExpect(status().isNotFound());
        patch("/api/orders/" + orderId + "/cancel", other, null).andExpect(status().isNotFound());
        get("/api/orders/" + orderId + "/payment-info", other).andExpect(status().isNotFound());
        get("/api/orders/" + orderId, member).andExpect(status().isOk());
    }

    // Admin xem được mọi đơn và lọc theo trạng thái
    @Test
    void adminSeesAllOrdersAndFiltersByStatus() throws Exception {
        int first = createOrderViaApi(member, 1);
        createOrderViaApi(other, 1);
        patch("/api/admin/orders/" + first + "/status", admin, statusJson("CONFIRMED"));
        get("/api/admin/orders", admin).andExpect(jsonPath("$.totalElements").value(2));
        get("/api/admin/orders?status=CONFIRMED", admin).andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/orders/" + first, admin).andExpect(status().isOk());
        get("/api/admin/orders/99999", admin).andExpect(status().isNotFound());
    }

    // Thông tin chuyển khoản chỉ có với đơn BANK_TRANSFER
    @Test
    void paymentInfoOnlyForBankTransfer() throws Exception {
        int codOrder = createOrderViaApi(member, 1);
        get("/api/orders/" + codOrder + "/payment-info", member).andExpect(status().isBadRequest());

        addToCart(member, product, 1);
        String json = "{\"receiverName\":\"A\",\"receiverPhone\":\"0912345678\","
                + "\"shippingAddress\":\"Hanoi\",\"paymentMethod\":\"BANK_TRANSFER\"}";
        MvcResult result = post("/api/orders", member, json).andExpect(status().isCreated()).andReturn();
        int bankOrder = readOrderId(result);
        get("/api/orders/" + bankOrder + "/payment-info", member)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bankName").value("VCB"))
                .andExpect(jsonPath("$.accountNumber").value("0123456789"))
                .andExpect(jsonPath("$.amount").value(130000));
    }
}
