package Util;

import Model.Order;

public class OrderStatusRules {

    public static boolean isValidTransition(Order.Status from, Order.Status to) {
        if (from == null || to == null) {
            return false;
        }
        if (from == Order.Status.PENDING) {
            return to == Order.Status.READY
                    || to == Order.Status.WAITING_STOCK
                    || to == Order.Status.WAITING_ASSEMBLY
                    || to == Order.Status.CANCELLED;
        }
        if (from == Order.Status.WAITING_STOCK) {
            return to == Order.Status.WAITING_ASSEMBLY
                    || to == Order.Status.READY
                    || to == Order.Status.CANCELLED;
        }
        if (from == Order.Status.WAITING_ASSEMBLY) {
            return to == Order.Status.ASSEMBLING || to == Order.Status.CANCELLED;
        }
        if (from == Order.Status.ASSEMBLING) {
            return to == Order.Status.READY
                    || to == Order.Status.WAITING_STOCK
                    || to == Order.Status.CANCELLED;
        }
        if (from == Order.Status.READY) {
            return to == Order.Status.SHIPPING
                    || to == Order.Status.DELIVERED
                    || to == Order.Status.CANCELLED;
        }
        if (from == Order.Status.SHIPPING) {
            return to == Order.Status.DELIVERED
                    || to == Order.Status.READY
                    || to == Order.Status.CANCELLED;
        }
        return false;
    }

    public static boolean isValidPhone(String phone) {
        if (phone == null) {
            return false;
        }
        return phone.matches("^0[0-9]{9}$");
    }
}
