package Util;

import Model.Order;
import Model.OrderDetail;
import Model.Products;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OrderEmailTemplateTest {

    private Order buildOrder(Order.PaymentMethod method) {
        Products product = new Products();
        product.setProduct_name("Điện trở <10k>");
        OrderDetail detail = new OrderDetail();
        detail.setProduct(product);
        detail.setQuantity(3);
        detail.setPrice(new BigDecimal("1500"));
        List<OrderDetail> details = new ArrayList<>();
        details.add(detail);

        Order order = new Order();
        order.setOrderCode("DH001");
        order.setReceiverName("An");
        order.setPaymentMethod(method);
        order.setShippingFee(new BigDecimal("30000"));
        order.setTotal_price(new BigDecimal("34500"));
        order.setOrderDetails(details);
        order.setStatus(Order.Status.PENDING);
        return order;
    }

    @Test
    void createdBodyEscapesHtmlAndShowsTotal() {
        String html = OrderEmailTemplate.buildCreatedBody("Shop", buildOrder(Order.PaymentMethod.COD));
        assertTrue(html.contains("DH001"));
        assertTrue(html.contains("&lt;10k&gt;"));
        assertFalse(html.contains("<10k>"));
        assertTrue(html.contains("34,500"));
    }

    @Test
    void bankTransferShowsTransferContent() {
        String html = OrderEmailTemplate.buildCreatedBody("Shop", buildOrder(Order.PaymentMethod.BANK_TRANSFER));
        assertTrue(html.contains("Nội dung chuyển khoản"));
    }

    @Test
    void shippingBodyShowsTrackingAndCancelShowsReason() {
        Order order = buildOrder(Order.PaymentMethod.COD);
        order.setStatus(Order.Status.SHIPPING);
        order.setTrackingCode("GHN123");
        order.setShippingUnit("GHN");
        assertTrue(OrderEmailTemplate.buildStatusBody("Shop", order, null).contains("GHN123"));

        order.setStatus(Order.Status.CANCELLED);
        assertTrue(OrderEmailTemplate.buildStatusBody("Shop", order, "Hết hàng").contains("Hết hàng"));
    }

    @Test
    void otpBodyShowsCode() {
        String html = OrderEmailTemplate.buildOtpBody("Shop", "123456");
        assertTrue(html.contains("123456"));
        assertTrue(html.contains("2 phút"));
    }

    @Test
    void customLineWithoutProductUsesStoredNameAndSpec() {
        Order order = buildOrder(Order.PaymentMethod.CASH);
        OrderDetail custom = new OrderDetail();
        custom.setLineType(OrderDetail.LineType.CUSTOM);
        custom.setName("Tản nước AIO 360");
        custom.setSpec("ARGB <3 quạt>");
        custom.setQuantity(1);
        custom.setPrice(new BigDecimal("2500000"));
        order.getOrderDetails().add(custom);
        order.setPickupAtStore(true);

        String html = OrderEmailTemplate.buildCreatedBody("Shop", order);
        assertTrue(html.contains("Tản nước AIO 360"));
        assertTrue(html.contains("ARGB &lt;3 quạt&gt;"));
        assertTrue(html.contains("Nhận tại cửa hàng"));
        assertTrue(html.contains("Tiền mặt tại cửa hàng"));
    }
}
