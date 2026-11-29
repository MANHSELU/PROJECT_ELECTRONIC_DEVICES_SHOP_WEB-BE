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
            "/api/settings/public",
            "/api/payments/vnpay/return",
            "/api/payments/vnpay/ipn",
            "/api/reviews/latest",
            "/api/vouchers/active",
            "/api/quotes/view/**"
    };
}
