package Util;

import Model.Order;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OrderStatusRulesTest {

    @Test
    void validTransitions() {
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.PENDING, Order.Status.CONFIRMED));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.CONFIRMED, Order.Status.SHIPPING));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.SHIPPING, Order.Status.DELIVERED));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.PENDING, Order.Status.CANCELLED));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.CONFIRMED, Order.Status.CANCELLED));
    }

    @Test
    void invalidTransitions() {
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.PENDING, Order.Status.SHIPPING));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.SHIPPING, Order.Status.CANCELLED));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.DELIVERED, Order.Status.PENDING));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.CANCELLED, Order.Status.CONFIRMED));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.PENDING, null));
    }

    @Test
    void phoneRule() {
        assertTrue(OrderStatusRules.isValidPhone("0912345678"));
        assertFalse(OrderStatusRules.isValidPhone("912345678"));
        assertFalse(OrderStatusRules.isValidPhone("09123456789"));
        assertFalse(OrderStatusRules.isValidPhone("09123abc78"));
        assertFalse(OrderStatusRules.isValidPhone(null));
    }
}
