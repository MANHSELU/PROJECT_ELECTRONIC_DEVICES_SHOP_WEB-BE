package Controller.admin;

import DTO.AdminUserDTO;
import DTO.ChangeRoleDTO;
import Interface.AdminUserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {
    @Autowired
    private AdminUserService adminUserService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getUsers(@RequestParam(defaultValue = "") String keyword,
                                      @RequestParam(required = false) String status,
                                      @RequestParam(defaultValue = "0") int page,
                                      @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(adminUserService.getUsers(keyword, status, page, size));
    }

    @PatchMapping("/{id}/ban")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> banUser(Authentication authentication, @PathVariable int id) {
        String adminEmail = (String) authentication.getPrincipal();
        adminUserService.banUser(id, adminEmail);
        return ResponseEntity.ok(Map.of("message", "Đã khóa người dùng"));
    }

    @PatchMapping("/{id}/unban")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> unbanUser(@PathVariable int id) {
        adminUserService.unbanUser(id);
        return ResponseEntity.ok(Map.of("message", "Đã mở khóa người dùng"));
    }

    @PatchMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> changeRole(Authentication authentication, @PathVariable int id,
                                        @RequestBody ChangeRoleDTO request) {
        String adminEmail = (String) authentication.getPrincipal();
        AdminUserDTO updated = adminUserService.changeRole(id, request, adminEmail);
        return ResponseEntity.ok(updated);
    }
}
