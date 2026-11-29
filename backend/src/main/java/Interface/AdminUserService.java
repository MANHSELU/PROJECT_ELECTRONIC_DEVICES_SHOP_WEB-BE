package Interface;

import DTO.AdminUserDTO;
import DTO.AdminUserPageDTO;
import DTO.ChangeRoleDTO;
import DTO.CreateStaffDTO;

public interface AdminUserService {
    AdminUserPageDTO getUsers(String keyword, String status, int page, int size);

    void banUser(int userId, String adminEmail);

    void unbanUser(int userId);

    AdminUserDTO createStaff(CreateStaffDTO request);

    AdminUserDTO changeRole(int userId, ChangeRoleDTO request, String adminEmail);
}
