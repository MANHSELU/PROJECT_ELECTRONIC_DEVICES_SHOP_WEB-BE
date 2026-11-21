package Services.admin;

import DTO.AdminUserDTO;
import DTO.AdminUserPageDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.AdminUserService;
import Model.Users;
import Repository.user.AdminUserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class AdminUserServiceImpl implements AdminUserService {
    @Autowired
    private AdminUserRepository adminUserRepository;

    @Override
    public AdminUserPageDTO getUsers(String keyword, String status, int page, int size) {
        // Chuẩn hóa tham số: size mặc định 20, tối đa 100
        String safeKeyword = "";
        if (keyword != null) {
            safeKeyword = keyword.trim();
        }
        if (page < 0) {
            page = 0;
        }
        if (size < 1) {
            size = 20;
        }
        if (size > 100) {
            size = 100;
        }
        Pageable pageable = PageRequest.of(page, size, Sort.by("user_id").descending());

        // Tìm kiếm có hoặc không lọc theo trạng thái
        Page<Users> result;
        if (status == null || status.isBlank()) {
            result = adminUserRepository.search(safeKeyword, pageable);
        } else {
            result = adminUserRepository.searchByStatus(safeKeyword, parseStatus(status), pageable);
        }

        // Đổi sang DTO và gắn số đơn hàng
        List<AdminUserDTO> content = new ArrayList<>();
        for (Users user : result.getContent()) {
            AdminUserDTO dto = new AdminUserDTO(user);
            dto.setOrderCount(adminUserRepository.countOrdersByUser(user.getUser_id()));
            content.add(dto);
        }
        return new AdminUserPageDTO(content, page, size, result.getTotalElements(), result.getTotalPages());
    }

    @Override
    public void banUser(int userId, String adminEmail) {
        Users user = findUser(userId);
        // Không được khóa chính mình hoặc tài khoản ADMIN
        if (user.getEmail().equals(adminEmail)) {
            throw new AppException(ErrorCode.CANNOT_BAN_SELF);
        }
        if (user.getRole() == Users.Role.ADMIN) {
            throw new AppException(ErrorCode.CANNOT_BAN_ADMIN);
        }
        user.setStatus(Users.Status.BANNED);
        adminUserRepository.save(user);
    }

    @Override
    public void unbanUser(int userId) {
        Users user = findUser(userId);
        user.setStatus(Users.Status.ACTIVE);
        adminUserRepository.save(user);
    }

    private Users findUser(int userId) {
        Users user = adminUserRepository.findById(userId).orElse(null);
        if (user == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return user;
    }

    private Users.Status parseStatus(String status) {
        if (status.equalsIgnoreCase("ACTIVE")) {
            return Users.Status.ACTIVE;
        }
        if (status.equalsIgnoreCase("BANNED")) {
            return Users.Status.BANNED;
        }
        throw new AppException(ErrorCode.INVALID_USER_STATUS);
    }
}
