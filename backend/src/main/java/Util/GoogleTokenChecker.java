package Util;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

// Kiểm tra nội dung JSON mà Google tokeninfo trả về (không gọi mạng)
public class GoogleTokenChecker {

    private final ObjectMapper objectMapper = new ObjectMapper();

    // Đọc chuỗi JSON, trả về null nếu không đọc được
    public JsonNode parse(String json) {
        if (json == null || json.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readTree(json);
        } catch (Exception ex) {
            return null;
        }
    }

    // aud phải trùng với client id đã cấu hình
    public boolean isAudienceValid(JsonNode node, String clientId) {
        if (node == null || clientId == null || clientId.isBlank()) {
            return false;
        }
        String aud = getText(node, "aud");
        return clientId.equals(aud);
    }

    // email_verified có thể là chuỗi "true" hoặc boolean true
    public boolean isEmailVerified(JsonNode node) {
        if (node == null) {
            return false;
        }
        String value = getText(node, "email_verified");
        return "true".equals(value);
    }

    public String getEmail(JsonNode node) {
        return getText(node, "email");
    }

    // Lấy tên hiển thị; nếu Google không trả tên thì dùng phần trước @ của email
    public String getName(JsonNode node) {
        String name = getText(node, "name");
        if (name != null && !name.isBlank()) {
            return name;
        }
        String email = getEmail(node);
        if (email == null) {
            return null;
        }
        int at = email.indexOf('@');
        if (at > 0) {
            return email.substring(0, at);
        }
        return email;
    }

    private String getText(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull()) {
            return null;
        }
        return node.get(field).asText();
    }
}
