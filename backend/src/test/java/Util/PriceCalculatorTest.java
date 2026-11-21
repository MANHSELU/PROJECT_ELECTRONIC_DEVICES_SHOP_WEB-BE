package Util;

import Model.PriceTier;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PriceCalculatorTest {
    private final BigDecimal base = new BigDecimal("1000");

    // Tạo danh sách 2 bậc: từ 10 cái giá 900, từ 100 cái giá 700 (cố ý để lộn thứ tự)
    private List<PriceTier> makeTiers() {
        List<PriceTier> tiers = new ArrayList<>();
        tiers.add(new PriceTier(100, new BigDecimal("700")));
        tiers.add(new PriceTier(10, new BigDecimal("900")));
        return tiers;
    }

    @Test
    void noTiersUsesBasePrice() {
        assertEquals(base, PriceCalculator.getUnitPrice(base, 50, new ArrayList<>()));
        assertEquals(base, PriceCalculator.getUnitPrice(base, 50, null));
    }

    @Test
    void belowFirstTierUsesBasePrice() {
        assertEquals(base, PriceCalculator.getUnitPrice(base, 9, makeTiers()));
    }

    @Test
    void exactlyAtTierUsesTierPrice() {
        assertEquals(new BigDecimal("900"), PriceCalculator.getUnitPrice(base, 10, makeTiers()));
        assertEquals(new BigDecimal("700"), PriceCalculator.getUnitPrice(base, 100, makeTiers()));
    }

    @Test
    void betweenTiersUsesLowerTier() {
        assertEquals(new BigDecimal("900"), PriceCalculator.getUnitPrice(base, 99, makeTiers()));
        assertEquals(new BigDecimal("700"), PriceCalculator.getUnitPrice(base, 500, makeTiers()));
    }

    @Test
    void lineTotalUsesAppliedPrice() {
        assertEquals(new BigDecimal("9000"), PriceCalculator.getLineTotal(base, 10, makeTiers()));
    }
}
