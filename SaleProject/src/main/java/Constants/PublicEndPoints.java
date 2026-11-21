package Constants;

public class PublicEndPoints {
    public static final String[] PUBLIC_API = {
            "/api/login",
            "/api/logout",
            "/api/auth/google",
            "/api/auth/google/config",
            "/api/register",
            "/api/verify",
            "/api/sendOTP",
            "/api/resetPass",
            "/api/products",
            "/api/products/**",
            "/api/categories",
            "/api/categories/**",
            "/api/payments/vnpay/return",
            "/api/payments/vnpay/ipn"
    };
}
