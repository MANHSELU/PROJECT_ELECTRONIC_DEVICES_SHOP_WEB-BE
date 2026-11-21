package Util;

import Model.Voucher;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

class VoucherCalculatorTest {

    private Voucher makeVoucher(Voucher.Type type, String value) {
        Voucher voucher = new Voucher();
        voucher.setCode("TEST10");
        voucher.setType(type);
        voucher.setValue(new BigDecimal(value));
        voucher.setMinOrderAmount(BigDecimal.ZERO);
        return voucher;
    }

    @Test
    void percentIsRoundedDown() {
        Voucher voucher = makeVoucher(Voucher.Type.PERCENT, "10");
        // 10% của 12345 = 1234.5 -> 1234
        assertEquals(new BigDecimal("1234"), VoucherCalculator.calculateDiscount(voucher, new BigDecimal("12345")));
    }

    @Test
    void percentIsCappedByMaxDiscount() {
        Voucher voucher = makeVoucher(Voucher.Type.PERCENT, "20");
        voucher.setMaxDiscount(new BigDecimal("50000"));
        assertEquals(new BigDecimal("50000"), VoucherCalculator.calculateDiscount(voucher, new BigDecimal("1000000")));
    }

    @Test
    void fixedUsesValue() {
        Voucher voucher = makeVoucher(Voucher.Type.FIXED, "30000");
        assertEquals(new BigDecimal("30000"), VoucherCalculator.calculateDiscount(voucher, new BigDecimal("100000")));
    }

    @Test
    void discountIsCappedAtSubtotal() {
        Voucher voucher = makeVoucher(Voucher.Type.FIXED, "30000");
        assertEquals(new BigDecimal("20000"), VoucherCalculator.calculateDiscount(voucher, new BigDecimal("20000")));
    }

    @Test
    void belowMinOrderGivesZeroAndError() {
        Voucher voucher = makeVoucher(Voucher.Type.FIXED, "30000");
        voucher.setMinOrderAmount(new BigDecimal("200000"));
        BigDecimal subtotal = new BigDecimal("100000");
        assertEquals(BigDecimal.ZERO, VoucherCalculator.calculateDiscount(voucher, subtotal));
        assertNotNull(VoucherCalculator.checkError(voucher, subtotal, LocalDateTime.now()));
    }

    @Test
    void validVoucherHasNoError() {
        Voucher voucher = makeVoucher(Voucher.Type.FIXED, "10000");
        assertNull(VoucherCalculator.checkError(voucher, new BigDecimal("100000"), LocalDateTime.now()));
    }

    @Test
    void expiredNotStartedAndUsedUpAreRejected() {
        LocalDateTime now = LocalDateTime.now();
        BigDecimal subtotal = new BigDecimal("100000");
        Voucher expired = makeVoucher(Voucher.Type.FIXED, "10000");
        expired.setEndAt(now.minusDays(1));
        assertNotNull(VoucherCalculator.checkError(expired, subtotal, now));
        Voucher future = makeVoucher(Voucher.Type.FIXED, "10000");
        future.setStartAt(now.plusDays(1));
        assertNotNull(VoucherCalculator.checkError(future, subtotal, now));
        Voucher usedUp = makeVoucher(Voucher.Type.FIXED, "10000");
        usedUp.setUsageLimit(5);
        usedUp.setUsedCount(5);
        assertNotNull(VoucherCalculator.checkError(usedUp, subtotal, now));
    }

    @Test
    void inactiveOrMissingVoucherIsRejected() {
        BigDecimal subtotal = new BigDecimal("100000");
        Voucher voucher = makeVoucher(Voucher.Type.FIXED, "10000");
        voucher.setActive(false);
        assertNotNull(VoucherCalculator.checkError(voucher, subtotal, LocalDateTime.now()));
        assertNotNull(VoucherCalculator.checkError(null, subtotal, LocalDateTime.now()));
    }
}
