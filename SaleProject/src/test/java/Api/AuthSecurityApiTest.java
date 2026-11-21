package Api;

import Model.Users;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Test đăng nhập, đăng xuất và phân quyền
class AuthSecurityApiTest extends ApiTestBase {

    // Chưa đăng nhập gọi API cần quyền -> 401
    @Test
    void protectedEndpointsReturn401WithoutCookie() throws Exception {
        get("/api/cart", null).andExpect(status().isUnauthorized());
        get("/api/orders", null).andExpect(status().isUnauthorized());
        get("/api/admin/dashboard", null).andExpect(status().isUnauthorized());
        get("/api/notifications", null).andExpect(status().isUnauthorized());
        get("/api/profile", null).andExpect(status().isUnauthorized());
    }

    // Token sai chữ ký thì coi như chưa đăng nhập
    @Test
    void invalidTokenReturns401() throws Exception {
        mockMvc.perform(MockMvcRequestBuilders.get("/api/cart").cookie(new Cookie("token", "abc.def.ghi")))
                .andExpect(status().isUnauthorized());
    }

    // MEMBER gọi API của admin -> 403
    @Test
    void memberCannotCallAdminEndpoints() throws Exception {
        Users member = createMember("member@test.com");
        get("/api/admin/dashboard", member).andExpect(status().isForbidden());
        get("/api/admin/users", member).andExpect(status().isForbidden());
        get("/api/admin/orders", member).andExpect(status().isForbidden());
        get("/api/admin/vouchers", member).andExpect(status().isForbidden());
        get("/api/admin/settings", member).andExpect(status().isForbidden());
        post("/api/admin/categories", member, "{\"name\":\"X\"}").andExpect(status().isForbidden());
    }

    // ADMIN gọi API giỏ hàng của member -> 403
    @Test
    void adminCannotCallMemberCart() throws Exception {
        Users admin = createAdmin("admin@test.com");
        get("/api/cart", admin).andExpect(status().isForbidden());
    }

    // Đăng nhập đúng -> 200 và có cookie token
    @Test
    void loginSuccessSetsTokenCookie() throws Exception {
        createMember("login@test.com");
        MvcResult result = mockMvc.perform(MockMvcRequestBuilders.post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"login@test.com\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Login successfully"))
                .andReturn();
        String cookieHeader = result.getResponse().getHeader("Set-Cookie");
        assertTrue(cookieHeader.startsWith("token="));
        assertTrue(cookieHeader.contains("HttpOnly"));
    }

    // Sai mật khẩu -> 400
    @Test
    void loginWithWrongPasswordReturns400() throws Exception {
        createMember("wrong@test.com");
        post("/api/login", null, "{\"email\":\"wrong@test.com\",\"password\":\"Sai@1234\"}")
                .andExpect(status().isBadRequest());
    }

    // Email không tồn tại -> 400
    @Test
    void loginWithUnknownEmailReturns400() throws Exception {
        post("/api/login", null, "{\"email\":\"none@test.com\",\"password\":\"Test@1234\"}")
                .andExpect(status().isBadRequest());
    }

    // Tài khoản bị khóa không đăng nhập được
    @Test
    void bannedUserCannotLogin() throws Exception {
        Users banned = createMember("banned@test.com");
        banned.setStatus(Users.Status.BANNED);
        userRepository.save(banned);
        post("/api/login", null, "{\"email\":\"banned@test.com\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isBadRequest());
    }

    // Đăng xuất xóa cookie (Max-Age=0), không cần đăng nhập
    @Test
    void logoutClearsCookie() throws Exception {
        MvcResult result = mockMvc.perform(MockMvcRequestBuilders.post("/api/logout"))
                .andExpect(status().isOk())
                .andReturn();
        String cookieHeader = result.getResponse().getHeader("Set-Cookie");
        assertTrue(cookieHeader.contains("Max-Age=0"));
    }

    // Cookie token nhận từ đăng nhập dùng được cho API cần quyền
    @Test
    void tokenFromLoginWorksOnProtectedEndpoint() throws Exception {
        createMember("flow@test.com");
        MvcResult login = mockMvc.perform(MockMvcRequestBuilders.post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"flow@test.com\",\"password\":\"" + PASSWORD + "\"}"))
                .andReturn();
        String header = login.getResponse().getHeader("Set-Cookie");
        String tokenValue = header.substring("token=".length(), header.indexOf(";"));
        mockMvc.perform(MockMvcRequestBuilders.get("/api/cart").cookie(new Cookie("token", tokenValue)))
                .andExpect(status().isOk());
    }
}
