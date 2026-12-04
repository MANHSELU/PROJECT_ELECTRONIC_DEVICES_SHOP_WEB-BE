package Services.admin;

import Util.InputRules;
import DTO.AdminUserDTO;
import DTO.AdminUserPageDTO;
import DTO.ChangeRoleDTO;
import DTO.CreateStaffDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.AdminUserService;
import Model.Users;
import Repository.user.AdminUserRepository;
import Repository.user.UserRepository;
import Util.PasswordRules;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class AdminUserServiceImpl implements AdminUserService {
    @Autowired
    private AdminUserRepository adminUserRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;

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

    @Override
    public AdminUserDTO createStaff(CreateStaffDTO request) {
        if (request == null || isBlank(request.getName()) || !isValidEmail(request.getEmail())) {
            throw new AppException(ErrorCode.STAFF_INFO_INVALID);
        }
        Users.Role role = parseRole(request.getRole());
        if (role != Users.Role.SALE && role != Users.Role.TECHNICIAN) {
            throw new AppException(ErrorCode.ROLE_INVALID);
        }
        if (!PasswordRules.isValid(request.getPassword())) {
            throw new AppException(ErrorCode.INVALID_PASSWORD_SYNTAX);
        }
        String name = InputRules.requireText(request.getName(), "Họ tên", InputRules.MIN_NAME, InputRules.MAX_NAME);
        String email = InputRules.requireText(request.getEmail(), "Email", 5, InputRules.MAX_NAME);
        if (userRepository.findByEmail(email) != null) {
            throw new AppException(ErrorCode.STAFF_EMAIL_EXISTED);
        }
        Users user = new Users();
        user.setUser_name(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);
        user.setIs_account_enabled(true);
        user.setStatus(Users.Status.ACTIVE);
        Users saved = adminUserRepository.save(user);
        return new AdminUserDTO(saved);
    }

    @Override
    public AdminUserDTO changeRole(int userId, ChangeRoleDTO request, String adminEmail) {
        Users user = findUser(userId);
        if (user.getEmail().equals(adminEmail)) {
            throw new AppException(ErrorCode.CANNOT_CHANGE_OWN_ROLE);
        }
        if (user.getRole() == Users.Role.ADMIN) {
            throw new AppException(ErrorCode.CANNOT_CHANGE_ADMIN_ROLE);
        }
        if (request == null) {
            throw new AppException(ErrorCode.ROLE_INVALID);
        }
        Users.Role newRole = parseRole(request.getRole());
        if (newRole == Users.Role.ADMIN) {
            throw new AppException(ErrorCode.CANNOT_GRANT_ADMIN);
        }
        if (newRole != Users.Role.MEMBER && newRole != Users.Role.SALE && newRole != Users.Role.TECHNICIAN) {
            throw new AppException(ErrorCode.ROLE_INVALID);
        }
        user.setRole(newRole);
        Users saved = adminUserRepository.save(user);
        AdminUserDTO dto = new AdminUserDTO(saved);
        dto.setOrderCount(adminUserRepository.countOrdersByUser(saved.getUser_id()));
        return dto;
    }

    private Users.Role parseRole(String role) {
        if (role == null) {
            throw new AppException(ErrorCode.ROLE_INVALID);
        }
        Users.Role[] roles = Users.Role.values();
        for (Users.Role item : roles) {
            if (item.name().equalsIgnoreCase(role.trim())) {
                return item;
            }
        }
        throw new AppException(ErrorCode.ROLE_INVALID);
    }

    private boolean isBlank(String text) {
        return text == null || text.trim().isEmpty();
    }

    private boolean isValidEmail(String email) {
        if (isBlank(email)) {
            return false;
        }
        return email.trim().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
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
