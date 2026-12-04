package Util;

import Exceptions.AppException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class InputRulesTest {

    @Test
    void textIsTrimmedAndLimited() {
        assertEquals("An", InputRules.requireText("  An  ", "Ten", 2, 3));
        assertThrows(AppException.class, () -> InputRules.requireText("A", "Ten", 2, 3));
        assertThrows(AppException.class, () -> InputRules.requireText("Anna", "Ten", 2, 3));
        assertThrows(AppException.class, () -> InputRules.requireText(null, "Ten", 2, 3));
        assertNull(InputRules.optionalText("   ", "Ghi chu", 5));
        assertEquals("abcde", InputRules.optionalText("abcde", "Ghi chu", 5));
        assertThrows(AppException.class, () -> InputRules.optionalText("abcdef", "Ghi chu", 5));
    }

    @Test
    void phoneNeedsTenDigitsStartingWithZero() {
        assertEquals("0912345678", InputRules.requirePhone("0912 345 678"));
        assertThrows(AppException.class, () -> InputRules.requirePhone("091234567"));
        assertThrows(AppException.class, () -> InputRules.requirePhone("1912345678"));
        assertThrows(AppException.class, () -> InputRules.requirePhone("abc"));
        assertThrows(AppException.class, () -> InputRules.requirePhone(null));
    }

    @Test
    void quantityAndMoneyHaveBounds() {
        assertDoesNotThrow(() -> InputRules.requireQuantity(999, 999, "So luong"));
        assertThrows(AppException.class, () -> InputRules.requireQuantity(1000, 999, "So luong"));
        assertThrows(AppException.class, () -> InputRules.requireQuantity(0, 999, "So luong"));
        assertThrows(AppException.class, () -> InputRules.requireQuantity(null, 999, "So luong"));

        assertDoesNotThrow(() -> InputRules.requireMoney(BigDecimal.ZERO, "Tien"));
        assertDoesNotThrow(() -> InputRules.requireMoney(new BigDecimal("1000000000.00"), "Tien"));
        assertThrows(AppException.class, () -> InputRules.requireMoney(new BigDecimal("1000000001"), "Tien"));
        assertThrows(AppException.class, () -> InputRules.requireMoney(new BigDecimal("-1"), "Tien"));
        assertThrows(AppException.class, () -> InputRules.requireMoney(new BigDecimal("10.5"), "Tien"));
        assertThrows(AppException.class, () -> InputRules.requireMoney(null, "Tien"));
        assertThrows(AppException.class, () -> InputRules.requirePositiveMoney(BigDecimal.ZERO, "Gia"));

        assertDoesNotThrow(() -> InputRules.requireTotal(new BigDecimal("10000000000")));
        assertThrows(AppException.class, () -> InputRules.requireTotal(new BigDecimal("10000000001")));
    }
}
