package Services.warranty;

import DTO.WarrantyLookupLineDTO;
import Model.Order;
import Model.OrderDetail;
import Model.Products;
import Repository.warranty.WarrantyOrderRepository;
import Util.PhoneUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Component
public class WarrantyLookupHelper {
    private static final int MIN_PHONE_DIGITS = 9;

    @Autowired
    private WarrantyOrderRepository warrantyOrderRepository;
    @Autowired
    private WarrantyDateCalculator dateCalculator;

    public List<WarrantyLookupLineDTO> lookup(String keyword) {
        List<Order> orders = findOrders(keyword.trim());
        List<WarrantyLookupLineDTO> lines = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();
        for (Order order : orders) {
            if (order.getStatus() != Order.Status.DELIVERED || order.getOrderDetails() == null) {
                continue;
            }
            for (OrderDetail detail : order.getOrderDetails()) {
                lines.add(buildLine(detail, now));
            }
        }
        return lines;
    }

    public WarrantyLookupLineDTO buildLine(OrderDetail detail, LocalDateTime now) {
        Order order = detail.getOrder();
        Products product = detail.getProduct();
        WarrantyLookupLineDTO line = new WarrantyLookupLineDTO();
        line.setOrderId(order.getOrder_id());
        line.setOrderCode(order.getOrderCode());
        line.setOrderDetailId(detail.getOrderDetail_id());
        line.setProductName(getLineName(detail));
        line.setQuantity(detail.getQuantity());
        line.setCustomerName(getOrderCustomerName(order));
        line.setCustomerPhone(getOrderPhone(order));
        LocalDateTime soldAt = dateCalculator.findSoldAt(order);
        line.setSoldAt(soldAt);
        if (product != null) {
            line.setProductId(product.getProduct_id());
        }
        Integer warrantyMonths = detail.getWarrantyMonths();
        if (warrantyMonths == null && product != null) {
            warrantyMonths = product.getWarrantyMonths();
        }
        line.setWarrantyMonths(warrantyMonths);
        LocalDateTime warrantyUntil = dateCalculator.calcWarrantyUntil(soldAt, line.getWarrantyMonths());
        line.setWarrantyUntil(warrantyUntil);
        line.setInWarranty(dateCalculator.checkInWarranty(warrantyUntil, now));
        return line;
    }

    public String getOrderPhone(Order order) {
        String phone = PhoneUtil.normalize(order.getCustomerPhone());
        if (phone.isEmpty()) {
            phone = PhoneUtil.normalize(order.getReceiverPhone());
        }
        if (phone.isEmpty() && order.getUsers() != null) {
            phone = PhoneUtil.normalize(order.getUsers().getPhone());
        }
        return phone;
    }

    public String getOrderCustomerName(Order order) {
        if (!isBlank(order.getCustomerName())) {
            return order.getCustomerName();
        }
        if (!isBlank(order.getReceiverName())) {
            return order.getReceiverName();
        }
        if (order.getUsers() != null) {
            return order.getUsers().getUser_name();
        }
        return "";
    }

    private List<Order> findOrders(String keyword) {
        List<Order> orders = warrantyOrderRepository.findByCodeIgnoreCase(keyword);
        if (!orders.isEmpty()) {
            return orders;
        }
        String phone = PhoneUtil.normalize(keyword);
        List<Order> result = new ArrayList<>();
        if (phone.length() < MIN_PHONE_DIGITS) {
            return result;
        }
        List<Order> deliveredOrders = warrantyOrderRepository.findOrdersWithStatus(Order.Status.DELIVERED);
        for (Order order : deliveredOrders) {
            if (phone.equals(getOrderPhone(order))) {
                result.add(order);
            }
        }
        return result;
    }

    private String getLineName(OrderDetail detail) {
        if (!isBlank(detail.getName())) {
            return detail.getName();
        }
        if (detail.getProduct() != null) {
            return detail.getProduct().getProduct_name();
        }
        return "";
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
