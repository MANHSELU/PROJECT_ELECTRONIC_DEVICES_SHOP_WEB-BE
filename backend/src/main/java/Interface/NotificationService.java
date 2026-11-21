package Interface;

import DTO.NotificationPageDTO;
import Model.Users;

public interface NotificationService {
    // Tạo thông báo cho một người dùng
    void notifyUser(Users user, String title, String message, String link);

    // Tạo thông báo cho tất cả admin
    void notifyAllAdmins(String title, String message, String link);

    NotificationPageDTO getMyNotifications(String email, int page, int size);

    void markRead(String email, int notificationId);

    void markAllRead(String email);
}
