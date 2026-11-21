package Services.order;

import Interface.NotificationService;
import Model.Order;
import Services.email.EmailService;
import Util.OrderEmailTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

// Gửi email đơn hàng. Lỗi gửi mail chỉ ghi log, không làm hỏng đơn hàng
@Service
public class OrderEmailService {
    @Autowired
    private EmailService emailService;
    @Autowired
    private NotificationService notificationService;

    @Value("${shop.name:SaleProject}")
    private String shopName;

    // Gọi sau khi đặt hàng thành công
    public void sendOrderCreated(Order order) {
        try {
            String to = order.getUsers().getEmail();
            String subject = OrderEmailTemplate.buildCreatedSubject(shopName, order);
            String body = OrderEmailTemplate.buildCreatedBody(shopName, order);
            emailService.sendHtmlAsync(to, subject, body);
        } catch (Exception ex) {
            System.out.println("Không dựng được email đặt hàng: " + ex.getMessage());
        }
        createOrderNotifications(order);
    }

    // Thông báo trong web: đơn mới cho khách và cho tất cả admin
    private void createOrderNotifications(Order order) {
        try {
            int orderId = order.getOrder_id();
            String title = "Đặt hàng thành công";
            String message = "Đơn hàng #" + orderId + " của bạn đã được tạo.";
            notificationService.notifyUser(order.getUsers(), title, message, "/orders/" + orderId);
            String adminTitle = "Có đơn hàng mới";
            String adminMessage = "Đơn hàng #" + orderId + " vừa được tạo.";
            notificationService.notifyAllAdmins(adminTitle, adminMessage, "/admin/orders/" + orderId);
        } catch (Exception ex) {
            System.out.println("Không tạo được thông báo đơn mới: " + ex.getMessage());
        }
    }

    // Gọi sau khi đổi trạng thái (xác nhận, giao, hủy...)
    public void sendStatusChanged(Order order, String reason) {
        try {
            String to = order.getUsers().getEmail();
            String subject = OrderEmailTemplate.buildStatusSubject(shopName, order);
            String body = OrderEmailTemplate.buildStatusBody(shopName, order, reason);
            emailService.sendHtmlAsync(to, subject, body);
        } catch (Exception ex) {
            System.out.println("Không dựng được email trạng thái đơn: " + ex.getMessage());
        }
        createStatusNotification(order);
    }

    // Thông báo trong web: đơn đổi trạng thái hoặc bị hủy thì báo cho khách
    private void createStatusNotification(Order order) {
        try {
            int orderId = order.getOrder_id();
            String title = "Đơn hàng được cập nhật";
            String message = "Đơn hàng #" + orderId + " chuyển sang trạng thái " + order.getStatus() + ".";
            notificationService.notifyUser(order.getUsers(), title, message, "/orders/" + orderId);
        } catch (Exception ex) {
            System.out.println("Không tạo được thông báo trạng thái đơn: " + ex.getMessage());
        }
    }
}
