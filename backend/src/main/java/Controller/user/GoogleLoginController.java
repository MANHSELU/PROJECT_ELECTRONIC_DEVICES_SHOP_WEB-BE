package Controller.user;

import DTO.GoogleLoginDTO;
import Exceptions.AppException;
import Interface.GoogleLoginService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth/google")
public class GoogleLoginController {
    @Autowired
    private GoogleLoginService googleLoginService;

    @GetMapping("/config")
    public ResponseEntity<?> getConfig() {
        return ResponseEntity.ok(Map.of("clientId", googleLoginService.getClientId()));
    }

    @PostMapping
    public ResponseEntity<?> login(@RequestBody GoogleLoginDTO dto, HttpServletResponse response) {
        try {
            String token = googleLoginService.loginWithGoogle(dto.getIdToken());
            // Đặt cookie giống đăng nhập thường
            response.setHeader("Set-Cookie",
                    "token=" + token + "; Path=/; HttpOnly; Max-Age=3600; SameSite=Lax");
            return ResponseEntity.ok(Map.of("message", "Login successfully"));
        } catch (AppException ex) {
            return ResponseEntity.status(ex.getErrorCode().getStatusCode()).body(Map.of("message", ex.getMessage()));
        }
    }
}
