package Util;

import Model.Order;

// Quy tắc chuyển trạng thái đơn hàng (không cần database nên dễ test)
public class OrderStatusRules {

    public static boolean isValidTransition(Order.Status from, Order.Status to) {
        if (from == null || to == null) {
            return false;
        }
        if (from == Order.Status.PENDING) {
            return to == Order.Status.CONFIRMED || to == Order.Status.CANCELLED;
        }
        if (from == Order.Status.CONFIRMED) {
            return to == Order.Status.SHIPPING || to == Order.Status.CANCELLED;
        }
        if (from == Order.Status.SHIPPING) {
            return to == Order.Status.DELIVERED;
        }
        // DELIVERED và CANCELLED là trạng thái cuối
        return false;
    }

    public static boolean isValidPhone(String phone) {
        if (phone == null) {
            return false;
        }
        return phone.matches("^0[0-9]{9}$");
    }
}
