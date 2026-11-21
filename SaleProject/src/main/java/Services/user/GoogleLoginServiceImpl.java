package Services.user;

import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.GoogleLoginService;
import Model.Users;
import Repository.user.UserRepository;
import Util.GoogleTokenChecker;
import Util.JwtUtil;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

@Service
public class GoogleLoginServiceImpl implements GoogleLoginService {
    private static final String TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo?id_token=";

    @Value("${google.client-id:}")
    private String clientId;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private JwtUtil jwtUtil;

    private final GoogleTokenChecker checker = new GoogleTokenChecker();

    @Override
    public String getClientId() {
        if (clientId == null) {
            return "";
        }
        return clientId;
    }

    @Override
    public String loginWithGoogle(String idToken) {
        // Chưa cấu hình client id thì không cho đăng nhập
        if (getClientId().isBlank()) {
            throw new AppException(ErrorCode.GOOGLE_NOT_CONFIGURED);
        }
        if (idToken == null || idToken.isBlank()) {
            throw new AppException(ErrorCode.GOOGLE_TOKEN_INVALID);
        }
        // Hỏi Google và kiểm tra nội dung trả về
        JsonNode node = checkTokenWithGoogle(idToken);
        // Tìm hoặc tạo tài khoản theo email
        Users user = findOrCreateUser(node);
        if (user.getStatus() == Users.Status.BANNED) {
            throw new AppException(ErrorCode.USER_BANNED);
        }
        return jwtUtil.generateToken(user.getEmail());
    }

    private JsonNode checkTokenWithGoogle(String idToken) {
        String body = callGoogle(idToken);
        JsonNode node = checker.parse(body);
        if (node == null || !checker.isAudienceValid(node, clientId)) {
            throw new AppException(ErrorCode.GOOGLE_TOKEN_INVALID);
        }
        if (!checker.isEmailVerified(node)) {
            throw new AppException(ErrorCode.GOOGLE_EMAIL_NOT_VERIFIED);
        }
        String email = checker.getEmail(node);
        if (email == null || email.isBlank()) {
            throw new AppException(ErrorCode.GOOGLE_TOKEN_INVALID);
        }
        return node;
    }

    // Gọi tokeninfo của Google, trả về chuỗi JSON (null nếu Google từ chối)
    private String callGoogle(String idToken) {
        try {
            String url = TOKENINFO_URL + URLEncoder.encode(idToken, StandardCharsets.UTF_8);
            HttpRequest request = HttpRequest.newBuilder(URI.create(url)).GET().build();
            HttpResponse<String> response = HttpClient.newHttpClient()
                    .send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                return null;
            }
            return response.body();
        } catch (Exception ex) {
            return null;
        }
    }

    private Users findOrCreateUser(JsonNode node) {
        String email = checker.getEmail(node);
        Users user = userRepository.FindByEmail(email);
        if (user != null) {
            return user;
        }
        // Tạo tài khoản mới với mật khẩu ngẫu nhiên đã băm
        Users newUser = new Users();
        newUser.setEmail(email);
        newUser.setUser_name(checker.getName(node));
        newUser.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
        newUser.setRole(Users.Role.MEMBER);
        newUser.setIs_account_enabled(true);
        newUser.setStatus(Users.Status.ACTIVE);
        return userRepository.save(newUser);
    }
}
