package Config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/*
 * Cấu hình VNPay (chỉ dùng SANDBOX). Khai báo trong application.properties
 * hoặc biến môi trường, KHÔNG ghi khóa thật vào code:
 *   vnpay.tmn-code    = mã website do VNPay cấp
 *   vnpay.hash-secret = chuỗi bí mật để ký (HMAC-SHA512)
 *   vnpay.pay-url     = https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
 *   vnpay.return-url  = http://localhost:8080/api/payments/vnpay/return
 * Địa chỉ frontend lấy từ frontend.url có sẵn.
 */
@Component
public class VnpayConfig {
    @Value("${vnpay.tmn-code:}")
    private String tmnCode;
    @Value("${vnpay.hash-secret:}")
    private String hashSecret;
    @Value("${vnpay.pay-url:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}")
    private String payUrl;
    @Value("${vnpay.return-url:http://localhost:8080/api/payments/vnpay/return}")
    private String returnUrl;
    @Value("${frontend.url:}")
    private String frontendUrl;

    public String getTmnCode() {
        return tmnCode;
    }

    public String getHashSecret() {
        return hashSecret;
    }

    public String getPayUrl() {
        return payUrl;
    }

    public String getReturnUrl() {
        return returnUrl;
    }

    public String getFrontendUrl() {
        return frontendUrl;
    }

    public boolean isConfigured() {
        return !tmnCode.isEmpty() && !hashSecret.isEmpty();
    }
}
