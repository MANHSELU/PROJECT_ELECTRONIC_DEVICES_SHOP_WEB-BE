package Util;

import Exceptions.AppException;
import Exceptions.ErrorCode;

import java.math.BigDecimal;

public class InputRules {
    public static final int MAX_NAME = 100;
    public static final int MAX_LINE_TEXT = 255;
    public static final int MAX_NOTE = 1000;
    public static final int MIN_NAME = 2;
    public static final int MIN_ADDRESS = 10;
    public static final int MAX_SALE_QUANTITY = 999;
    public static final int MAX_LINES = 100;
    public static final int MAX_WARRANTY_MONTHS = 120;
    public static final int MAX_STOCK = 100000;
    public static final int MAX_RECEIPT_QUANTITY = 10000;
    public static final int MAX_USAGE_LIMIT = 100000;
    public static final BigDecimal MAX_MONEY = new BigDecimal("1000000000");
    public static final BigDecimal MAX_TOTAL = new BigDecimal("10000000000");
    public static final BigDecimal MAX_SHIPPING_FEE = new BigDecimal("10000000");

    public static String requireText(String value, String label, int min, int max) {
        String text = "";
        if (value != null) {
            text = value.trim();
        }
        if (text.length() < min || text.length() > max) {
            throw invalid(label + " phải từ " + min + " đến " + max + " ký tự");
        }
        return text;
    }

    public static String optionalText(String value, String label, int max) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        String text = value.trim();
        if (text.length() > max) {
            throw invalid(label + " tối đa " + max + " ký tự");
        }
        return text;
    }

    public static String requirePhone(String value) {
        String phone = null;
        if (value != null) {
            phone = value.replaceAll("\\s", "");
        }
        if (!OrderStatusRules.isValidPhone(phone)) {
            throw new AppException(ErrorCode.INVALID_PHONE);
        }
        return phone;
    }

    public static void requireQuantity(Integer value, int max, String label) {
        if (value == null || value < 1 || value > max) {
            throw invalid(label + " phải từ 1 đến " + max);
        }
    }

    public static void requireMoney(BigDecimal value, String label) {
        if (value == null || value.signum() < 0 || value.compareTo(MAX_MONEY) > 0
                || value.stripTrailingZeros().scale() > 0) {
            throw invalid(label + " phải là số tiền nguyên từ 0 đến 1 tỷ đồng");
        }
    }

    public static void requireBigMoney(BigDecimal value, String label) {
        if (value == null || value.signum() < 0 || value.compareTo(MAX_TOTAL) > 0
                || value.stripTrailingZeros().scale() > 0) {
            throw invalid(label + " phải là số tiền nguyên từ 0 đến 10 tỷ đồng");
        }
    }

    public static void requirePositiveMoney(BigDecimal value, String label) {
        requireMoney(value, label);
        if (value.signum() == 0) {
            throw invalid(label + " phải lớn hơn 0");
        }
    }

    public static void requireTotal(BigDecimal value) {
        if (value.compareTo(MAX_TOTAL) > 0) {
            throw invalid("Tổng tiền một phiếu tối đa 10 tỷ đồng");
        }
    }

    private static AppException invalid(String message) {
        return new AppException(ErrorCode.INPUT_INVALID, message);
    }
}
