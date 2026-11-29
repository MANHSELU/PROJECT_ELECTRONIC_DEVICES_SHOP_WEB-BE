package Api;

import Interface.StockLedgerService;
import Model.Category;
import Model.Order;
import Model.Products;
import Model.StockMovement;
import Model.Users;
import Repository.product.StockMovementRepository;
import Services.order.OrderExpirationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class StockLedgerApiTest extends ApiTestBase {

    @Autowired
    private StockLedgerService stockLedgerService;
    @Autowired
    private StockMovementRepository stockMovementRepository;
    @Autowired
    private OrderExpirationService orderExpirationService;

    private Users member;
    private Category category;
    private Products product;

    @BeforeEach
    void setUpData() {
        member = createMember("member@test.com");
        category = createCategory("CPU", null);
        product = createProduct("Ryzen 5", "CPU-001", category, "100000", 10);
    }

    private int readOrderId(MvcResult result) throws Exception {
        String body = result.getResponse().getContentAsString();
        String idText = body.substring(body.indexOf("\"orderId\":") + 10);
        idText = idText.substring(0, idText.indexOf(","));
        return Integer.parseInt(idText);
    }

    private List<StockMovement> movementsOf(Products target) {
        return stockMovementRepository.findAllOfProduct(target.getProduct_id());
    }

    @Test
    void ledgerDecreaseNeverGoesNegative() {
        Products last = createProduct("Last one", "LAST-1", category, "50000", 1);
        boolean result = stockLedgerService.decrease(last, 2, StockMovement.Type.SALE, "ORDER", 1, null, "Test");
        assertFalse(result);
        assertEquals(1, stockOf(last));
        assertEquals(0, stockMovementRepository.count());
    }

    @Test
    void ledgerWritesMovementWithQuantityAfter() {
        Products one = createProduct("One", "ONE-1", category, "50000", 1);
        stockLedgerService.increase(one, 5, StockMovement.Type.RECEIPT, "RECEIPT", 7, null, "Nhap hang");
        assertEquals(6, stockOf(one));
        List<StockMovement> movements = movementsOf(one);
        assertEquals(1, movements.size());
        assertEquals(StockMovement.Type.RECEIPT, movements.get(0).getType());
        assertEquals(5, movements.get(0).getQuantityChange());
        assertEquals(6, movements.get(0).getQuantityAfter());
        assertEquals("RECEIPT", movements.get(0).getRefType());
        assertEquals(7, movements.get(0).getRefId());
    }

    @Test
    void ledgerDecreaseWritesNegativeMovement() {
        boolean result = stockLedgerService.decrease(product, 4, StockMovement.Type.DEFECT, null, null, null, "Hong");
        assertTrue(result);
        assertEquals(6, stockOf(product));
        List<StockMovement> movements = movementsOf(product);
        assertEquals(1, movements.size());
        assertEquals(-4, movements.get(0).getQuantityChange());
        assertEquals(6, movements.get(0).getQuantityAfter());
    }

    @Test
    void webOrderCreatesSaleMovement() throws Exception {
        addToCart(member, product, 2);
        MvcResult result = post("/api/orders", member, orderJson(null)).andExpect(status().isCreated()).andReturn();
        int orderId = readOrderId(result);
        List<StockMovement> movements = movementsOf(product);
        assertEquals(1, movements.size());
        StockMovement movement = movements.get(0);
        assertEquals(StockMovement.Type.SALE, movement.getType());
        assertEquals(-2, movement.getQuantityChange());
        assertEquals(8, movement.getQuantityAfter());
        assertEquals("ORDER", movement.getRefType());
        assertEquals(orderId, movement.getRefId());
        assertEquals(member.getUser_id(), movement.getCreatedBy().getUser_id());
    }

    @Test
    void cancelWebOrderCreatesReturnMovement() throws Exception {
        addToCart(member, product, 3);
        MvcResult result = post("/api/orders", member, orderJson(null)).andExpect(status().isCreated()).andReturn();
        int orderId = readOrderId(result);
        patch("/api/orders/" + orderId + "/cancel", member, null).andExpect(status().isOk());
        assertEquals(10, stockOf(product));
        List<StockMovement> movements = movementsOf(product);
        assertEquals(2, movements.size());
        StockMovement last = movements.get(0);
        assertEquals(StockMovement.Type.ORDER_CANCEL_RETURN, last.getType());
        assertEquals(3, last.getQuantityChange());
        assertEquals(10, last.getQuantityAfter());
        assertEquals(orderId, last.getRefId());
    }

    @Test
    void webOrderStoresSourceAndCustomerInfo() throws Exception {
        addToCart(member, product, 1);
        MvcResult result = post("/api/orders", member, orderJson(null)).andExpect(status().isCreated()).andReturn();
        int orderId = readOrderId(result);
        Order order = orderRepository.findById(orderId).get();
        assertEquals(Order.Source.WEB, order.getSource());
        assertEquals("Nguyen Van A", order.getCustomerName());
        assertEquals("0912345678", order.getCustomerPhone());
    }

    @Test
    void expirationJobOnlyCancelsWebOrders() {
        Order webOrder = createOrderWithStatus(member, product, 1, Order.Status.PENDING);
        webOrder.setPaymentMethod(Order.PaymentMethod.BANK_TRANSFER);
        webOrder.setCreatedAt(LocalDateTime.now().minusDays(2));
        orderRepository.save(webOrder);
        Order staffOrder = createOrderWithStatus(member, product, 1, Order.Status.PENDING);
        staffOrder.setPaymentMethod(Order.PaymentMethod.BANK_TRANSFER);
        staffOrder.setCreatedAt(LocalDateTime.now().minusDays(2));
        staffOrder.setSource(Order.Source.STAFF);
        orderRepository.save(staffOrder);
        orderExpirationService.cancelExpiredOrders();
        assertEquals(Order.Status.CANCELLED, orderRepository.findById(webOrder.getOrder_id()).get().getStatus());
        assertEquals(Order.Status.PENDING, orderRepository.findById(staffOrder.getOrder_id()).get().getStatus());
    }
}
