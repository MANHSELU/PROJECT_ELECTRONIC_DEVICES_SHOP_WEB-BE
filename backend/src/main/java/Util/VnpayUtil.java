package Util;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

// Hàm hỗ trợ ký và kiểm tra chữ ký VNPay (không phụ thuộc Spring)
public class VnpayUtil {

    // Sắp xếp theo tên tham số, mã hóa giá trị, nối thành key=value&key=value
    public static String buildQuery(Map<String, String> params) {
        List<String> keys = new ArrayList<>(params.keySet());
        Collections.sort(keys);
        StringBuilder query = new StringBuilder();
        for (String key : keys) {
            String value = params.get(key);
            if (value == null || value.isEmpty()) {
                continue;
            }
            if (query.length() > 0) {
                query.append('&');
            }
            query.append(encode(key)).append('=').append(encode(value));
        }
        return query.toString();
    }

    public static String encode(String text) {
        return URLEncoder.encode(text, StandardCharsets.US_ASCII);
    }

    // HMAC-SHA512 trả về chuỗi hex
    public static String hmacSha512(String secret, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            byte[] bytes = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : bytes) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Không thể tạo chữ ký VNPay");
        }
    }

    // Tạo URL thanh toán đầy đủ có vnp_SecureHash ở cuối
    public static String buildPaymentUrl(String payUrl, Map<String, String> params, String secret) {
        String query = buildQuery(params);
        String hash = hmacSha512(secret, query);
        return payUrl + "?" + query + "&vnp_SecureHash=" + hash;
    }

    // Kiểm tra chữ ký của dữ liệu VNPay gửi về (bỏ vnp_SecureHash và vnp_SecureHashType)
    public static boolean verify(Map<String, String> params, String secret) {
        String receivedHash = params.get("vnp_SecureHash");
        if (receivedHash == null || secret == null || secret.isEmpty()) {
            return false;
        }
        Map<String, String> data = new java.util.HashMap<>();
        for (Map.Entry<String, String> entry : params.entrySet()) {
            String key = entry.getKey();
            if (key.startsWith("vnp_") && !key.equals("vnp_SecureHash") && !key.equals("vnp_SecureHashType")) {
                data.put(key, entry.getValue());
            }
        }
        String expected = hmacSha512(secret, buildQuery(data));
        // So sánh trong thời gian không đổi để tránh bị dò chữ ký
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                receivedHash.toLowerCase().getBytes(StandardCharsets.UTF_8));
    }
}
