package Services.order;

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
    }
}
