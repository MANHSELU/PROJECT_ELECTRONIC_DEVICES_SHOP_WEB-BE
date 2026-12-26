package Services.order;

import Util.InputRules;
import DTO.OrderDTO;
import DTO.OrderPageDTO;
import DTO.UpdateOrderStatusDTO;
import DTO.UpdatePaymentDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.AdminOrderService;
import Interface.PaymentReceiptService;
import Mapper.OrderMapper;
import Model.Order;
import Model.Users;
import Repository.user.UserRepository;
import Repository.product.OrderRepository;
import Repository.product.OrderStatusHistoryRepository;
import Util.OrderSpecs;
import Util.OrderStatusRules;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
public class AdminOrderServiceImpl implements AdminOrderService {
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private OrderStatusHistoryRepository historyRepository;
    @Autowired
    private OrderMapper orderMapper;
    @Autowired
    private OrderCancelService orderCancelService;
    @Autowired
    private OrderEmailService orderEmailService;
    @Autowired
    private PaymentReceiptService paymentReceiptService;
    @Autowired
    private UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public OrderPageDTO searchOrders(Order.Status status, String keyword, LocalDate fromDate, LocalDate toDate, boolean needRefund, int page, int size) {
        Specification<Order> spec = OrderSpecs.search(status, keyword, fromDate, toDate);
        if (needRefund) {
            spec = spec.and(OrderSpecs.needRefund());
        }
        Pageable pageable = PageRequest.of(fixPage(page), fixSize(size));
        Page<Order> orderPage = orderRepository.findAll(spec, pageable);
        return orderMapper.toPageDTO(orderPage);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDTO getOrder(int orderId) {
        return toOrderDTO(findOrder(orderId));
    }

    @Override
    @Transactional
    public OrderDTO updateStatus(int orderId, UpdateOrderStatusDTO request, String adminEmail) {
        Order order = findOrder(orderId);
        boolean isAdmin = isAdmin(adminEmail);
        if (isAdmin && request != null && request.getStatus() != Order.Status.CANCELLED) {
            throw new AppException(ErrorCode.ORDER_STATUS_CANCEL_ONLY);
        }
        // Kiểm tra bước chuyển trạng thái có hợp lệ không
        if (request == null || !OrderStatusRules.isValidTransition(order.getStatus(), request.getStatus())) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS);
        }
        String note = InputRules.optionalText(request.getNote(), "Ghi chú", InputRules.MAX_LINE_TEXT);
        boolean failedDelivery = order.getStatus() == Order.Status.SHIPPING && request.getStatus() != Order.Status.DELIVERED;
        if (failedDelivery && note == null) {
            throw new AppException(ErrorCode.ORDER_RETURN_NOTE_REQUIRED);
        }
        // Lưu mã vận đơn và đơn vị vận chuyển nếu admin có nhập
        if (failedDelivery) {
            order.setTrackingCode(null);
        } else if (!isAdmin) {
            saveShippingInfo(order, request);
        }
        if (request.getStatus() == Order.Status.CANCELLED) {
            orderCancelService.cancelOrder(orderId, adminEmail, note);
        } else {
            changeStatus(order, request.getStatus(), adminEmail, note);
            // Gửi email báo đổi trạng thái (xác nhận, giao hàng, đã giao)
            orderEmailService.sendStatusChanged(order, note);
        }
        return toOrderDTO(findOrder(orderId));
    }

    @Override
    @Transactional
    public OrderDTO updatePayment(int orderId, UpdatePaymentDTO request, String actorEmail) {
        Order order = findOrder(orderId);
        if (request == null || request.getPaymentStatus() == null) {
            throw new AppException(ErrorCode.INVALID_PAYMENT_STATUS);
        }
        // Đơn đã hủy thì không đánh dấu đã thanh toán
        if (order.getStatus() == Order.Status.CANCELLED && request.getPaymentStatus() == Order.PaymentStatus.PAID) {
            throw new AppException(ErrorCode.INVALID_PAYMENT_STATUS);
        }
        if (needsCollectReceipt(order, request.getPaymentStatus())) {
            paymentReceiptService.collectRemaining(order, request.getMethod(), request.getNote(), actorEmail);
        }
        order.setPaymentStatus(request.getPaymentStatus());
        orderRepository.save(order);
        return toOrderDTO(order);
    }

    private boolean isAdmin(String email) {
        Users actor = userRepository.findByEmail(email);
        return actor != null && actor.getRole() == Users.Role.ADMIN;
    }

    private boolean needsCollectReceipt(Order order, Order.PaymentStatus newStatus) {
        if (newStatus != Order.PaymentStatus.PAID) {
            return false;
        }
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            return false;
        }
        return order.getPaymentMethod() != Order.PaymentMethod.VNPAY;
    }

    private void changeStatus(Order order, Order.Status newStatus, String changedBy, String note) {
        Order.Status oldStatus = order.getStatus();
        order.setStatus(newStatus);
        orderRepository.save(order);
        orderCancelService.writeHistory(order, oldStatus, newStatus, changedBy, note);
    }

    private void saveShippingInfo(Order order, UpdateOrderStatusDTO request) {
        if (request.getTrackingCode() != null && !request.getTrackingCode().trim().isEmpty()) {
            order.setTrackingCode(request.getTrackingCode().trim());
        }
        if (request.getShippingUnit() != null && !request.getShippingUnit().trim().isEmpty()) {
            order.setShippingUnit(request.getShippingUnit().trim());
        }
    }

    private Order findOrder(int orderId) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        return order;
    }

    private OrderDTO toOrderDTO(Order order) {
        return orderMapper.toOrderDTO(order, historyRepository.findByOrderOrderByChangedAtAsc(order));
    }

    private int fixPage(int page) {
        if (page < 0) {
            return 0;
        }
        return page;
    }

    private int fixSize(int size) {
        if (size < 1) {
            return 10;
        }
        if (size > 50) {
            return 50;
        }
        return size;
    }
}
