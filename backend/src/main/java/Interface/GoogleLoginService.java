package Interface;

public interface GoogleLoginService {
    // Trả về client id đã cấu hình (rỗng nếu chưa có)
    String getClientId();

    // Kiểm tra idToken, tạo tài khoản nếu cần, trả về JWT của hệ thống
    String loginWithGoogle(String idToken);
}
