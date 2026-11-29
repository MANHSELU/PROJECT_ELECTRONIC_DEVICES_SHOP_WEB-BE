package Util;

import Model.Order;
import Model.OrderDetail;

import java.math.BigDecimal;
import java.text.DecimalFormat;

// Dựng nội dung HTML cho email (không phụ thuộc Spring nên dễ test)
public class OrderEmailTemplate {
    private static final String NAVY = "#0F2A43";

    // Chặn HTML do người dùng nhập
    public static String escape(String text) {
        if (text == null) {
            return "";
        }
        String result = text.replace("&", "&amp;");
        result = result.replace("<", "&lt;");
        result = result.replace(">", "&gt;");
        result = result.replace("\"", "&quot;");
        result = result.replace("'", "&#39;");
        return result;
    }

    public static String formatMoney(BigDecimal money) {
        if (money == null) {
            return "0 đ";
        }
        DecimalFormat format = new DecimalFormat("#,###");
        return format.format(money) + " đ";
    }

    public static String paymentMethodName(Order.PaymentMethod method) {
        if (method == Order.PaymentMethod.BANK_TRANSFER) {
            return "Chuyển khoản ngân hàng";
        }
        if (method == Order.PaymentMethod.VNPAY) {
            return "VNPay";
        }
        if (method == Order.PaymentMethod.CASH) {
            return "Tiền mặt tại cửa hàng";
        }
        return "Thanh toán khi nhận hàng (COD)";
    }

    public static String buildCreatedSubject(String shopName, Order order) {
        return "[" + shopName + "] Xác nhận đơn hàng " + order.getOrderCode();
    }

    public static String buildStatusSubject(String shopName, Order order) {
        return "[" + shopName + "] Đơn hàng " + order.getOrderCode() + " " + statusText(order.getStatus());
    }

    // Email đặt hàng thành công
    public static String buildCreatedBody(String shopName, Order order) {
        StringBuilder body = new StringBuilder();
        body.append(startPage(shopName, "Đặt hàng thành công"));
        body.append("<p>Xin chào ").append(escape(order.getReceiverName())).append(", cảm ơn bạn đã đặt hàng.</p>");
        body.append("<p>Mã đơn hàng: <b>").append(escape(order.getOrderCode())).append("</b></p>");
        body.append(buildItemsTable(order));
        body.append(buildReceiverInfo(order));
        body.append(buildPaymentInfo(order));
        body.append(endPage());
        return body.toString();
    }

    // Email khi đổi trạng thái đơn
    public static String buildStatusBody(String shopName, Order order, String reason) {
        StringBuilder body = new StringBuilder();
        body.append(startPage(shopName, "Cập nhật đơn hàng"));
        body.append("<p>Mã đơn hàng: <b>").append(escape(order.getOrderCode())).append("</b></p>");
        body.append("<p>Đơn hàng của bạn ").append(statusText(order.getStatus())).append(".</p>");
        if (order.getStatus() == Order.Status.SHIPPING) {
            body.append(buildTrackingInfo(order));
        }
        if (order.getStatus() == Order.Status.CANCELLED && reason != null && !reason.trim().isEmpty()) {
            body.append("<p>Lý do: ").append(escape(reason)).append("</p>");
        }
        body.append(endPage());
        return body.toString();
    }

    // Email OTP quên mật khẩu
    public static String buildOtpBody(String shopName, String otp) {
        StringBuilder body = new StringBuilder();
        body.append(startPage(shopName, "Mã xác nhận OTP"));
        body.append("<p>Mã OTP đặt lại mật khẩu của bạn là:</p>");
        body.append("<p style='text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px;color:")
                .append(NAVY).append(";'>").append(escape(otp)).append("</p>");
        body.append("<p>Mã có hiệu lực trong 2 phút. Không chia sẻ mã này cho bất kỳ ai.</p>");
        body.append(endPage());
        return body.toString();
    }

    public static String statusText(Order.Status status) {
        if (status == Order.Status.READY) {
            return "đã sẵn sàng giao";
        }
        if (status == Order.Status.WAITING_STOCK) {
            return "đang chờ hàng về";
        }
        if (status == Order.Status.WAITING_ASSEMBLY) {
            return "đang chờ lắp ráp";
        }
        if (status == Order.Status.ASSEMBLING) {
            return "đang được lắp ráp";
        }
        if (status == Order.Status.SHIPPING) {
            return "đang được giao";
        }
        if (status == Order.Status.DELIVERED) {
            return "đã giao thành công";
        }
        if (status == Order.Status.CANCELLED) {
            return "đã bị hủy";
        }
        return "đang chờ xử lý";
    }

    private static String startPage(String shopName, String title) {
        return "<div style='font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;'>"
                + "<div style='background:" + NAVY + ";color:#ffffff;padding:16px 24px;'>"
                + "<div style='font-size:20px;font-weight:bold;'>" + escape(shopName) + "</div>"
                + "<div style='font-size:14px;'>" + escape(title) + "</div></div>"
                + "<div style='padding:24px;color:#333333;font-size:14px;'>";
    }

    private static String endPage() {
        return "<p style='color:#999999;font-size:12px;'>Email tự động, vui lòng không trả lời.</p></div></div>";
    }

    public static String lineName(OrderDetail detail) {
        if (detail.getName() != null && !detail.getName().trim().isEmpty()) {
            return detail.getName();
        }
        if (detail.getProduct() != null) {
            return detail.getProduct().getProduct_name();
        }
        return "";
    }

    private static String buildItemsTable(Order order) {
        StringBuilder table = new StringBuilder();
        table.append("<table style='width:100%;border-collapse:collapse;'>");
        table.append("<tr style='background:#f3f4f6;'><th align='left'>Sản phẩm</th>");
        table.append("<th>SL</th><th align='right'>Đơn giá</th></tr>");
        if (order.getOrderDetails() != null) {
            for (OrderDetail detail : order.getOrderDetails()) {
                table.append("<tr><td>").append(escape(lineName(detail)));
                if (detail.getSpec() != null && !detail.getSpec().trim().isEmpty()) {
                    table.append("<br><small>").append(escape(detail.getSpec())).append("</small>");
                }
                table.append("</td>");
                table.append("<td align='center'>").append(detail.getQuantity()).append("</td>");
                table.append("<td align='right'>").append(formatMoney(detail.getPrice())).append("</td></tr>");
            }
        }
        table.append("</table>");
        table.append("<p>Phí vận chuyển: ").append(formatMoney(order.getShippingFee())).append("<br>");
        table.append("<b>Tổng thanh toán: ").append(formatMoney(order.getTotal_price())).append("</b></p>");
        return table.toString();
    }

    private static String buildReceiverInfo(Order order) {
        if (order.isPickupAtStore()) {
            return "<p><b>Thông tin nhận hàng</b><br>"
                    + "Người nhận: " + escape(order.getReceiverName()) + "<br>"
                    + "Điện thoại: " + escape(order.getReceiverPhone()) + "<br>"
                    + "Nhận tại cửa hàng</p>";
        }
        return "<p><b>Thông tin nhận hàng</b><br>"
                + "Người nhận: " + escape(order.getReceiverName()) + "<br>"
                + "Điện thoại: " + escape(order.getReceiverPhone()) + "<br>"
                + "Địa chỉ: " + escape(order.getShippingAddress()) + "</p>";
    }

    private static String buildPaymentInfo(Order order) {
        StringBuilder info = new StringBuilder();
        info.append("<p>Phương thức thanh toán: <b>").append(paymentMethodName(order.getPaymentMethod())).append("</b></p>");
        if (order.getPaymentMethod() == Order.PaymentMethod.BANK_TRANSFER) {
            info.append("<p>Nội dung chuyển khoản: <b style='color:").append(NAVY).append(";'>")
                    .append(escape(order.getOrderCode())).append("</b></p>");
        }
        return info.toString();
    }

    private static String buildTrackingInfo(Order order) {
        StringBuilder info = new StringBuilder();
        if (order.getShippingUnit() != null && !order.getShippingUnit().isEmpty()) {
            info.append("<p>Đơn vị vận chuyển: <b>").append(escape(order.getShippingUnit())).append("</b></p>");
        }
        if (order.getTrackingCode() != null && !order.getTrackingCode().isEmpty()) {
            info.append("<p>Mã vận đơn: <b>").append(escape(order.getTrackingCode())).append("</b></p>");
        }
        return info.toString();
    }
}
