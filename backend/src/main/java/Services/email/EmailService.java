package Services.email;

import Util.OrderEmailTemplate;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private final JavaMailSender javaMailSender;

    @Value("${spring.mail.username:no-reply@yourdomain.com}")
    private String mailUsername;
    @Value("${shop.mail.from:}")
    private String mailFrom;
    @Value("${shop.name:SaleProject}")
    private String shopName;

    public EmailService(JavaMailSender javaMailSender) {
        this.javaMailSender = javaMailSender;
    }

    // Email xác thực tài khoản (nút "Xác thực tài khoản")
    public void sendEmail(String to, String subject, String content) throws MessagingException {
        MimeMessage message = javaMailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(getFromAddress());
        helper.setTo(to);
        helper.setSubject(subject);

        String htmlContent =
                "<div style='font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:30px;border:1px solid #e0e0e0;border-radius:10px;'>" +
                        "<h2 style='color:#333;text-align:center;'>Xác thực tài khoản</h2>" +
                        "<p style='color:#555;text-align:center;'>Nhấn vào nút bên dưới để xác thực tài khoản của bạn:</p>" +
                        "<div style='text-align:center;margin:30px 0;'>" +
                        "<a href='" + content + "' " +
                        "target='_blank' " +
                        "rel='noopener noreferrer' " +
                        "style='padding:12px 30px;background:#4CAF50;color:white;text-decoration:none;border-radius:6px;font-size:16px;font-weight:bold;display:inline-block;'>" +
                        "✅ Xác thực tài khoản</a>" +
                        "</div>" +
                        "<p style='color:#999;font-size:13px;text-align:center;'>Hoặc copy link này vào trình duyệt:<br>" +
                        "<a href='" + content + "' style='color:#4CAF50;'>" + content + "</a></p>" +
                        "<p style='color:#999;font-size:12px;text-align:center;'>Link sẽ hết hạn sau 30 phút.</p>" +
                        "<p style='color:#999;font-size:12px;text-align:center;'>Nếu bạn không đăng ký tài khoản, vui lòng bỏ qua email này.</p>" +
                        "</div>";

        helper.setText(htmlContent, true);
        javaMailSender.send(message);
    }

    // Gửi email HTML bất kỳ (dùng cho OTP, đơn hàng)
    public void sendHtml(String to, String subject, String htmlBody) throws MessagingException {
        MimeMessage message = javaMailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(getFromAddress());
        helper.setTo(to);
        helper.setSubject(subject);
        helper.setText(htmlBody, true);
        javaMailSender.send(message);
    }

    // Gửi nền: lỗi gửi mail chỉ ghi log, không ảnh hưởng nghiệp vụ gọi nó
    @Async
    public void sendHtmlAsync(String to, String subject, String htmlBody) {
        try {
            sendHtml(to, subject, htmlBody);
        } catch (Exception ex) {
            System.out.println("Không gửi được email tới " + to + ": " + ex.getMessage());
        }
    }

    // Email OTP quên mật khẩu: hiện rõ mã 6 số, hiệu lực 2 phút
    public void sendOtpEmail(String to, String otp) throws MessagingException {
        String html = OrderEmailTemplate.buildOtpBody(shopName, otp);
        sendHtml(to, "[" + shopName + "] Mã xác nhận OTP", html);
    }

    // Địa chỉ gửi: shop.mail.from, nếu trống thì dùng spring.mail.username
    private String getFromAddress() {
        if (mailFrom != null && !mailFrom.trim().isEmpty()) {
            return mailFrom.trim();
        }
        return mailUsername;
    }
}
