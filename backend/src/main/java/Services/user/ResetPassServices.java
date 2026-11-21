package Services.user;

import Exceptions.AppException;
import Exceptions.ErrorCode;
import Model.Users;
import Repository.user.UserRepository;
import Util.PasswordRules;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class ResetPassServices {
    private static final int MAX_OTP_ATTEMPTS = 5;

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;

    public void resetPass(String email, String otp, String newPassword, String confirmNewPassword){
        Users user = userRepository.FindByEmail(email);
        if(user == null){
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        // Kiểm tra OTP (đúng, còn hạn, chưa bị khóa)
        checkOtp(user, otp);
        if(newPassword == null || !newPassword.equals(confirmNewPassword)){
            throw new AppException(ErrorCode.INVALID_CONFIRM_PASSWORD);
        }
        if(!PasswordRules.isValid(newPassword)){
            throw new AppException(ErrorCode.INVALID_PASSWORD_SYNTAX);
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        // OTP chỉ dùng một lần: xóa OTP và số lần thử
        clearOtp(user);
        userRepository.save(user);
    }

    private void checkOtp(Users user, String otp){
        boolean noOtp = user.getOtp() == null || user.getOtp_expired_at() == null;
        if(noOtp || user.getOtp_expired_at().isBefore(LocalDateTime.now())){
            throw new AppException(ErrorCode.INVALID_OTP);
        }
        if(otp == null || !otp.equals(user.getOtp())){
            countWrongAttempt(user);
        }
    }

    // Tăng số lần nhập sai, đủ 5 lần thì hủy OTP
    private void countWrongAttempt(Users user){
        int attempts = user.getOtp_attempts() + 1;
        user.setOtp_attempts(attempts);
        if(attempts >= MAX_OTP_ATTEMPTS){
            clearOtp(user);
            userRepository.save(user);
            throw new AppException(ErrorCode.OTP_TOO_MANY_ATTEMPTS);
        }
        userRepository.save(user);
        throw new AppException(ErrorCode.INVALID_OTP);
    }

    private void clearOtp(Users user){
        user.setOtp(null);
        user.setOtp_created_at(null);
        user.setOtp_expired_at(null);
        user.setOtp_attempts(0);
    }
}
