package Services.payment;

import Config.VnpayConfig;
import DTO.VnpayIpnResponseDTO;
import DTO.VnpayUrlDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.VnpayService;
import Model.Order;
import Model.Payment;
import Model.Users;
import Repository.product.OrderRepository;
import Repository.product.PaymentRepository;
import Repository.user.UserRepository;
import Services.order.OrderCancelService;
import Util.VnpayUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class VnpayServiceImpl implements VnpayService {
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    @Autowired
    private VnpayConfig vnpayConfig;
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PaymentRepository paymentRepository;
    @Autowired
    private OrderCancelService orderCancelService;

    @Override
    @Transactional(readOnly = true)
    public VnpayUrlDTO createPaymentUrl(String email, int orderId, String clientIp) {
        if (!vnpayConfig.isConfigured()) {
            throw new AppException(ErrorCode.VNPAY_NOT_CONFIGURED);
        }
        Order order = findOwnOrder(email, orderId);
        // Chỉ đơn VNPAY, chưa thanh toán, đang chờ xác nhận mới được thanh toán
        if (order.getPaymentMethod() != Order.PaymentMethod.VNPAY
                || order.getPaymentStatus() != Order.PaymentStatus.UNPAID
                || order.getStatus() != Order.Status.PENDING) {
            throw new AppException(ErrorCode.VNPAY_ORDER_INVALID);
        }
        Map<String, String> params = buildRequestParams(order, clientIp);
        String url = VnpayUtil.buildPaymentUrl(vnpayConfig.getPayUrl(), params, vnpayConfig.getHashSecret());
        return new VnpayUrlDTO(url);
    }

    @Override
    @Transactional
    public VnpayIpnResponseDTO handleIpn(Map<String, String> params) {
        try {
            // Bước 1: kiểm tra chữ ký
            if (!VnpayUtil.verify(params, vnpayConfig.getHashSecret())) {
                return new VnpayIpnResponseDTO("97", "Invalid signature");
            }
            // Bước 2: tìm đơn theo mã đơn
            Order order = orderRepository.findByOrderCode(params.get("vnp_TxnRef")).orElse(null);
            if (order == null) {
                return new VnpayIpnResponseDTO("01", "Order not found");
            }
            // Bước 3: kiểm tra số tiền
            if (!isAmountValid(order, params.get("vnp_Amount"))) {
                return new VnpayIpnResponseDTO("04", "Invalid amount");
            }
            // Bước 4: đơn đã xử lý rồi thì không xử lý lại
            if (order.getPaymentStatus() != Order.PaymentStatus.UNPAID) {
                return new VnpayIpnResponseDTO("02", "Order already confirmed");
            }
            applyResult(order, params);
            return new VnpayIpnResponseDTO("00", "Confirm Success");
        } catch (Exception e) {
            // Lỗi bất ngờ: hủy transaction để không lưu dở dang
            org.springframework.transaction.interceptor.TransactionAspectSupport
                    .currentTransactionStatus().setRollbackOnly();
            return new VnpayIpnResponseDTO("99", "Unknown error");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public String buildReturnRedirect(Map<String, String> params) {
        String result = "failed";
        Integer orderId = null;
        if (VnpayUtil.verify(params, vnpayConfig.getHashSecret())) {
            Order order = orderRepository.findByOrderCode(params.get("vnp_TxnRef")).orElse(null);
            if (order != null) {
                orderId = order.getOrder_id();
            }
            if (isSuccess(params)) {
                result = "success";
            }
        }
        String base = vnpayConfig.getFrontendUrl();
        if (orderId == null) {
            return base + "/orders?payment=" + result;
        }
        return base + "/orders/" + orderId + "?payment=" + result;
    }

    private Map<String, String> buildRequestParams(Order order, String clientIp) {
        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        Map<String, String> params = new HashMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", vnpayConfig.getTmnCode());
        params.put("vnp_Amount", toVnpAmount(order.getTotal_price()));
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", order.getOrderCode());
        params.put("vnp_OrderInfo", "Thanh toan don hang " + order.getOrderCode());
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", vnpayConfig.getReturnUrl());
        params.put("vnp_IpAddr", clientIp);
        params.put("vnp_CreateDate", now.format(DATE_FORMAT));
        params.put("vnp_ExpireDate", now.plusMinutes(15).format(DATE_FORMAT));
        return params;
    }

    // Số tiền gửi VNPay = giá * 100, không có phần thập phân
    private String toVnpAmount(BigDecimal price) {
        return price.multiply(new BigDecimal(100)).setScale(0, RoundingMode.HALF_UP).toPlainString();
    }

    private boolean isAmountValid(Order order, String amount) {
        if (amount == null) {
            return false;
        }
        return toVnpAmount(order.getTotal_price()).equals(amount);
    }

    private boolean isSuccess(Map<String, String> params) {
        return "00".equals(params.get("vnp_ResponseCode")) && "00".equals(params.get("vnp_TransactionStatus"));
    }

    private void applyResult(Order order, Map<String, String> params) {
        boolean success = isSuccess(params);
        Order.PaymentStatus newStatus = Order.PaymentStatus.FAILED;
        if (success) {
            newStatus = Order.PaymentStatus.PAID;
        }
        order.setPaymentStatus(newStatus);
        orderRepository.save(order);
        savePayment(order, params, newStatus);
        if (success) {
            orderCancelService.writeHistory(order, order.getStatus(), order.getStatus(), "VNPAY",
                    "Thanh toán VNPay thành công, mã giao dịch " + params.get("vnp_TransactionNo"));
        } else {
            // Thanh toán thất bại: hủy đơn và hoàn lại tồn kho
            orderCancelService.cancelOrder(order.getOrder_id(), "VNPAY",
                    "Thanh toán VNPay thất bại, mã lỗi " + params.get("vnp_ResponseCode"));
        }
    }

    private void savePayment(Order order, Map<String, String> params, Order.PaymentStatus status) {
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setMethod(Order.PaymentMethod.VNPAY);
        payment.setStatus(status);
        payment.setAmount(order.getTotal_price());
        payment.setVnpTxnRef(params.get("vnp_TxnRef"));
        payment.setVnpTransactionNo(params.get("vnp_TransactionNo"));
        payment.setVnpBankCode(params.get("vnp_BankCode"));
        payment.setRawResponse(buildRawResponse(params));
        payment.setCreatedAt(LocalDateTime.now());
        if (status == Order.PaymentStatus.PAID) {
            payment.setPaidAt(LocalDateTime.now());
        }
        paymentRepository.save(payment);
    }

    // Lưu lại các tham số vnp_* (không lưu chữ ký) để đối soát
    private String buildRawResponse(Map<String, String> params) {
        List<String> keys = new ArrayList<>(params.keySet());
        Collections.sort(keys);
        StringBuilder raw = new StringBuilder();
        for (String key : keys) {
            if (key.startsWith("vnp_") && !key.equals("vnp_SecureHash") && !key.equals("vnp_SecureHashType")) {
                raw.append(key).append('=').append(params.get(key)).append('&');
            }
        }
        return raw.toString();
    }

    private Order findOwnOrder(String email, int orderId) {
        Users user = userRepository.findByEmail(email);
        Order order = orderRepository.findById(orderId).orElse(null);
        if (user == null || order == null || order.getUsers() == null || order.getUsers().getUser_id() != user.getUser_id()) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        return order;
    }
}
