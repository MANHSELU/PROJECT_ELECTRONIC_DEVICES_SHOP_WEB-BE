package Interface;

import DTO.AdminUserPageDTO;

public interface AdminUserService {
    AdminUserPageDTO getUsers(String keyword, String status, int page, int size);

    void banUser(int userId, String adminEmail);

    void unbanUser(int userId);
}
