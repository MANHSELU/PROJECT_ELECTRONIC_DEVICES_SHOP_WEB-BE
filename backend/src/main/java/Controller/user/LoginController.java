package Controller.user;

import DTO.LoginDTO;
import Exceptions.AppException;
import Services.user.LoginServices;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class LoginController {
    @Autowired
    private LoginServices loginServices;

        @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginDTO loginDTO, BindingResult bindingResult, HttpServletResponse response) {
        try {
            if(bindingResult.hasErrors()) {
                String errorMessage = bindingResult
                        .getFieldErrors()
                        .get(0)
                        .getDefaultMessage();
                return ResponseEntity.status(400).body(Map.of("message", errorMessage));
            }
            String token = loginServices.Login(loginDTO);
            response.setHeader("Set-Cookie",
                    "token=" + token + "; Path=/; HttpOnly; Max-Age=3600; SameSite=Lax");
            return ResponseEntity.status(200).body(Map.of("message", "Login successfully"));
        } catch (AppException ex) {
            // Giữ đúng mã HTTP của lỗi (ví dụ 429 khi đăng nhập sai quá nhiều)
            return ResponseEntity.status(ex.getErrorCode().getStatusCode()).body(Map.of("message", ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(400).body(Map.of("message", ex.getMessage()));
        }
    }

    // Đăng xuất: xóa cookie token (dùng được cả khi chưa đăng nhập)
    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletResponse response) {
        response.setHeader("Set-Cookie",
                "token=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax");
        return ResponseEntity.ok(Map.of("message", "Logout successfully"));
    }
}
