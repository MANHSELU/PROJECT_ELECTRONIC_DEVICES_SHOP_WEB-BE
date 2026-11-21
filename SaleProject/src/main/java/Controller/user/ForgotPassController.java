package Controller.user;

import DTO.ForgotPassDTO;
import Services.user.ForgotPassServices;
import jakarta.mail.MessagingException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class ForgotPassController {
    @Autowired
    private ForgotPassServices forgotPassService;

    // Lỗi AppException do GlobalExceptionHandler trả về dạng JSON { code, message }
    @PostMapping("/sendOTP")
    public ResponseEntity<?> forgotPass(@RequestBody ForgotPassDTO forgotPassDTO) throws MessagingException {
        forgotPassService.forgotPassRequest(forgotPassDTO.getEmail());
        return ResponseEntity.ok(Map.of("message", "Send OTP Success"));
    }
}
