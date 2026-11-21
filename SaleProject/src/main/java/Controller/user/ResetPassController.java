package Controller.user;

import DTO.ResetPassDTO;
import Services.user.ResetPassServices;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class ResetPassController {
    @Autowired
    private ResetPassServices resetPassServices;

    // Lỗi AppException do GlobalExceptionHandler trả về dạng JSON { code, message }
    @PatchMapping("/resetPass")
    public ResponseEntity<?> resetPass(@RequestBody ResetPassDTO resetPassDTO) {
        resetPassServices.resetPass(resetPassDTO.getEmail(), resetPassDTO.getOtp(), resetPassDTO.getNewPass(), resetPassDTO.getConfirmNewPass());
        return ResponseEntity.ok(Map.of("message", "Reset Pass Successfully !"));
    }
}
