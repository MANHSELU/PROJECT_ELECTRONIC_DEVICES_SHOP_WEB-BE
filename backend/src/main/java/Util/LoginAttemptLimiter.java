package Util;

import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

// Giới hạn đăng nhập sai: tối đa 5 lần trong 10 phút cho mỗi email (lưu trong bộ nhớ)
@Component
public class LoginAttemptLimiter {
    private static final int MAX_FAILED = 5;
    private static final int WINDOW_MINUTES = 10;

    private final Map<String, Integer> failedCounts = new HashMap<>();
    private final Map<String, LocalDateTime> firstFailedTimes = new HashMap<>();

    // Email đã bị chặn chưa
    public synchronized boolean isBlocked(String email) {
        removeIfWindowPassed(email);
        Integer count = failedCounts.get(email);
        if (count == null) {
            return false;
        }
        return count >= MAX_FAILED;
    }

    // Ghi nhận một lần đăng nhập sai
    public synchronized void recordFailure(String email) {
        removeIfWindowPassed(email);
        Integer count = failedCounts.get(email);
        if (count == null) {
            failedCounts.put(email, 1);
            firstFailedTimes.put(email, LocalDateTime.now());
        } else {
            failedCounts.put(email, count + 1);
        }
    }

    // Đăng nhập thành công thì xóa bộ đếm
    public synchronized void clear(String email) {
        failedCounts.remove(email);
        firstFailedTimes.remove(email);
    }

    // Hết 10 phút kể từ lần sai đầu tiên thì tính lại từ đầu
    private void removeIfWindowPassed(String email) {
        LocalDateTime first = firstFailedTimes.get(email);
        if (first != null && first.plusMinutes(WINDOW_MINUTES).isBefore(LocalDateTime.now())) {
            clear(email);
        }
    }
}
