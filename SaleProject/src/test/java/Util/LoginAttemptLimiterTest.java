package Util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LoginAttemptLimiterTest {

    @Test
    void blockedAfterFiveFailures() {
        LoginAttemptLimiter limiter = new LoginAttemptLimiter();
        for (int i = 0; i < 4; i++) {
            limiter.recordFailure("a@x.com");
        }
        assertFalse(limiter.isBlocked("a@x.com"));
        limiter.recordFailure("a@x.com");
        assertTrue(limiter.isBlocked("a@x.com"));
    }

    @Test
    void clearResetsCounter() {
        LoginAttemptLimiter limiter = new LoginAttemptLimiter();
        for (int i = 0; i < 5; i++) {
            limiter.recordFailure("a@x.com");
        }
        limiter.clear("a@x.com");
        assertFalse(limiter.isBlocked("a@x.com"));
    }
}
