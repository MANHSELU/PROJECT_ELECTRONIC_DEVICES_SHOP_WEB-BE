package Util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PasswordRulesTest {

    @Test
    void validPassword() {
        assertTrue(PasswordRules.isValid("Abcdef1#"));
    }

    @Test
    void tooShort() {
        assertFalse(PasswordRules.isValid("Abc1#"));
    }

    @Test
    void missingUpper() {
        assertFalse(PasswordRules.isValid("abcdef1#"));
    }

    @Test
    void missingLower() {
        assertFalse(PasswordRules.isValid("ABCDEF1#"));
    }

    @Test
    void missingDigit() {
        assertFalse(PasswordRules.isValid("Abcdefg#"));
    }

    @Test
    void missingSpecial() {
        assertFalse(PasswordRules.isValid("Abcdefg1"));
    }

    @Test
    void nullPassword() {
        assertFalse(PasswordRules.isValid(null));
    }
}
