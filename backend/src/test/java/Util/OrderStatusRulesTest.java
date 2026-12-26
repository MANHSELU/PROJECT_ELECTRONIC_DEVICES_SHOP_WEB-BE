package Util;

import Model.Order;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OrderStatusRulesTest {

    @Test
    void validTransitions() {
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.PENDING, Order.Status.READY));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.READY, Order.Status.SHIPPING));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.SHIPPING, Order.Status.DELIVERED));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.PENDING, Order.Status.CANCELLED));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.READY, Order.Status.CANCELLED));
    }

    @Test
    void invalidTransitions() {
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.PENDING, Order.Status.SHIPPING));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.SHIPPING, Order.Status.PENDING));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.DELIVERED, Order.Status.PENDING));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.CANCELLED, Order.Status.READY));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.PENDING, null));
    }

    @Test
    void newStaffTransitions() {
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.PENDING, Order.Status.WAITING_STOCK));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.PENDING, Order.Status.WAITING_ASSEMBLY));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.WAITING_STOCK, Order.Status.WAITING_ASSEMBLY));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.WAITING_STOCK, Order.Status.READY));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.WAITING_STOCK, Order.Status.CANCELLED));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.WAITING_ASSEMBLY, Order.Status.ASSEMBLING));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.WAITING_ASSEMBLY, Order.Status.CANCELLED));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.ASSEMBLING, Order.Status.READY));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.ASSEMBLING, Order.Status.WAITING_STOCK));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.ASSEMBLING, Order.Status.CANCELLED));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.READY, Order.Status.DELIVERED));

        assertFalse(OrderStatusRules.isValidTransition(Order.Status.WAITING_STOCK, Order.Status.ASSEMBLING));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.WAITING_STOCK, Order.Status.SHIPPING));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.WAITING_ASSEMBLY, Order.Status.READY));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.WAITING_ASSEMBLY, Order.Status.WAITING_STOCK));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.ASSEMBLING, Order.Status.DELIVERED));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.READY, Order.Status.WAITING_STOCK));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.READY, Order.Status.PENDING));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.SHIPPING, Order.Status.READY));
        assertTrue(OrderStatusRules.isValidTransition(Order.Status.SHIPPING, Order.Status.CANCELLED));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.DELIVERED, Order.Status.CANCELLED));
        assertFalse(OrderStatusRules.isValidTransition(Order.Status.CANCELLED, Order.Status.WAITING_STOCK));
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
