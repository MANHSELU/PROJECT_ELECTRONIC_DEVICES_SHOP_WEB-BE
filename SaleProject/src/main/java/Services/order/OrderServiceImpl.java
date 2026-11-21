package Services.order;

import DTO.CreateOrderDTO;
import DTO.OrderDTO;
import DTO.OrderPageDTO;
import DTO.PaymentInfoDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.OrderService;
import Mapper.OrderMapper;
import Model.Order;
import Model.OrderDetail;
import Model.PriceTier;
import Model.Products;
import Model.Shopping_Cart;
import Model.Users;
import Repository.product.OrderDetailRepository;
import Repository.product.OrderRepository;
import Repository.product.OrderStatusHistoryRepository;
import Repository.product.PriceTierRepository;
import Repository.product.ProductRepository;
import Repository.product.ShoppingCartRepository;
import Repository.user.UserRepository;
import Util.OrderSpecs;
import Util.OrderStatusRules;
import Util.PriceCalculator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class OrderServiceImpl implements OrderService {
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private OrderDetailRepository orderDetailRepository;
    @Autowired
    private OrderStatusHistoryRepository historyRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private ShoppingCartRepository shoppingCartRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PriceTierRepository priceTierRepository;
    @Autowired
    private OrderMapper orderMapper;
    @Autowired
    private OrderCancelService orderCancelService;
    @Autowired
    private OrderEmailService orderEmailService;

    @Value("${shop.shipping-fee:30000}")
    private BigDecimal shippingFee;
    @Value("${shop.free-ship-threshold:500000}")
    private BigDecimal freeShipThreshold;
    @Value("${shop.bank.name:VCB}")
    private String bankName;
    @Value("${shop.bank.account:0123456789}")
    private String bankAccount;
    @Value("${shop.bank.owner:SALE PROJECT}")
    private String bankOwner;

    @Override
    @Transactional
    public OrderDTO createOrder(String email, CreateOrderDTO request) {
        validateRequest(request);
        Users user = findUser(email);
        List<Shopping_Cart> cartLines = shoppingCartRepository.FindListByUser_Id(user.getUser_id());
        if (cartLines == null || cartLines.isEmpty()) {
            throw new AppException(ErrorCode.CART_EMPTY);
        }
        // Trừ kho từng dòng và tính tiền hàng theo giá trong DB
        List<OrderDetail> details = new ArrayList<>();
        BigDecimal subtotal = takeStockAndBuildDetails(cartLines, details);
        // Tạo đơn rồi lưu các dòng chi tiết
        Order order = buildOrder(user, request, subtotal);
        orderRepository.save(order);
        saveDetails(order, details);
        // Xóa các dòng giỏ hàng đã đặt và ghi lịch sử đầu tiên
        shoppingCartRepository.deleteAll(cartLines);
        orderCancelService.writeHistory(order, null, Order.Status.PENDING, user.getEmail(), "Tạo đơn hàng");
        // Gửi email xác nhận đơn (lỗi gửi mail không ảnh hưởng đơn)
        orderEmailService.sendOrderCreated(order);
        return toOrderDTO(order);
    }

    @Override
    public OrderPageDTO getMyOrders(String email, int page, int size) {
        Users user = findUser(email);
        Pageable pageable = PageRequest.of(fixPage(page), fixSize(size));
        Page<Order> orderPage = orderRepository.findAll(OrderSpecs.forUser(user), pageable);
        return orderMapper.toPageDTO(orderPage);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDTO getMyOrder(String email, int orderId) {
        Order order = findOwnOrder(email, orderId);
        return toOrderDTO(order);
    }

    @Override
    @Transactional
    public OrderDTO cancelMyOrder(String email, int orderId) {
        Order order = findOwnOrder(email, orderId);
        if (order.getStatus() != Order.Status.PENDING) {
            throw new AppException(ErrorCode.ORDER_CANNOT_CANCEL);
        }
        orderCancelService.cancelOrder(orderId, email, "Khách hàng hủy đơn");
        return toOrderDTO(findOwnOrder(email, orderId));
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentInfoDTO getPaymentInfo(String email, int orderId) {
        Order order = findOwnOrder(email, orderId);
        if (order.getPaymentMethod() != Order.PaymentMethod.BANK_TRANSFER) {
            throw new AppException(ErrorCode.ORDER_NOT_BANK_TRANSFER);
        }
        PaymentInfoDTO info = new PaymentInfoDTO();
        info.setBankName(bankName);
        info.setAccountNumber(bankAccount);
        info.setAccountOwner(bankOwner);
        info.setTransferContent(order.getOrderCode());
        info.setAmount(order.getTotal_price());
        info.setQrImageUrl(buildQrUrl(order));
        return info;
    }

    // Kiểm tra dữ liệu người dùng gửi lên
    private void validateRequest(CreateOrderDTO request) {
        if (request == null || isBlank(request.getReceiverName())
                || isBlank(request.getShippingAddress()) || request.getPaymentMethod() == null) {
            throw new AppException(ErrorCode.INVALID_ORDER_INFO);
        }
        if (!OrderStatusRules.isValidPhone(request.getReceiverPhone())) {
            throw new AppException(ErrorCode.INVALID_PHONE);
        }
    }

    private boolean isBlank(String text) {
        return text == null || text.trim().isEmpty();
    }

    private Users findUser(String email) {
        Users user = userRepository.findByEmail(email);
        if (user == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        if (user.getStatus() == Users.Status.BANNED) {
            throw new AppException(ErrorCode.USER_BANNED);
        }
        return user;
    }

    // Với mỗi dòng giỏ: lấy giá từ DB, trừ kho có điều kiện, tạo OrderDetail
    private BigDecimal takeStockAndBuildDetails(List<Shopping_Cart> cartLines, List<OrderDetail> details) {
        BigDecimal subtotal = BigDecimal.ZERO;
        for (Shopping_Cart line : cartLines) {
            Products product = productRepository.FindById(line.getProducts().getProduct_id());
            if (product == null) {
                throw new AppException(ErrorCode.PRODUCT_NOT_EXISTED);
            }
            int quantity = line.getQuantity();
            // Số lượng phải đạt MOQ, giá tính theo bậc giá của số lượng này
            if (quantity < product.getMin_order_qty()) {
                throw new AppException(ErrorCode.ORDER_BELOW_MIN_ORDER);
            }
            List<PriceTier> tiers = priceTierRepository.findByProductOrderByMinQtyAsc(product);
            BigDecimal unitPrice = PriceCalculator.getUnitPrice(product.getProduct_price(), quantity, tiers);
            if (quantity < 1) {
                throw new AppException(ErrorCode.OUT_OF_STOCK);
            }
            int updatedRows = productRepository.decreaseStock(product.getProduct_id(), quantity);
            if (updatedRows == 0) {
                throw new AppException(ErrorCode.OUT_OF_STOCK);
            }
            OrderDetail detail = new OrderDetail();
            detail.setProduct(product);
            detail.setQuantity(quantity);
            detail.setPrice(unitPrice);
            details.add(detail);
            subtotal = subtotal.add(unitPrice.multiply(BigDecimal.valueOf(quantity)));
        }
        return subtotal;
    }

    private Order buildOrder(Users user, CreateOrderDTO request, BigDecimal subtotal) {
        BigDecimal fee = calculateShippingFee(subtotal);
        LocalDateTime now = LocalDateTime.now();
        Order order = new Order();
        order.setUsers(user);
        order.setStatus(Order.Status.PENDING);
        order.setPaymentMethod(request.getPaymentMethod());
        order.setPaymentStatus(Order.PaymentStatus.UNPAID);
        order.setReceiverName(request.getReceiverName().trim());
        order.setReceiverPhone(request.getReceiverPhone());
        order.setShippingAddress(request.getShippingAddress().trim());
        order.setShippingFee(fee);
        order.setTotal_price(subtotal.add(fee));
        order.setOrder_Date(now);
        order.setCreatedAt(now);
        order.setOrderCode(generateOrderCode(now));
        return order;
    }

    // Miễn phí ship khi tiền hàng đạt ngưỡng
    private BigDecimal calculateShippingFee(BigDecimal subtotal) {
        if (subtotal.compareTo(freeShipThreshold) >= 0) {
            return BigDecimal.ZERO;
        }
        return shippingFee;
    }

    // Mã đơn dạng DH20261121-0001 (số thứ tự trong ngày)
    private String generateOrderCode(LocalDateTime now) {
        String prefix = "DH" + now.format(DateTimeFormatter.ofPattern("yyyyMMdd")) + "-";
        long count = orderRepository.countByOrderCodeStartingWith(prefix);
        return prefix + String.format("%04d", count + 1);
    }

    private void saveDetails(Order order, List<OrderDetail> details) {
        for (OrderDetail detail : details) {
            detail.setOrder(order);
            orderDetailRepository.save(detail);
        }
        order.setOrderDetails(details);
    }

    // Chỉ chủ đơn mới xem được, người khác coi như không tìm thấy
    private Order findOwnOrder(String email, int orderId) {
        Users user = findUser(email);
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null || order.getUsers().getUser_id() != user.getUser_id()) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        return order;
    }

    private OrderDTO toOrderDTO(Order order) {
        return orderMapper.toOrderDTO(order, historyRepository.findByOrderOrderByChangedAtAsc(order));
    }

    // Lưu ý: định dạng URL VietQR này cần được kiểm tra lại với tài liệu VietQR
    private String buildQrUrl(Order order) {
        return "https://img.vietqr.io/image/" + bankName + "-" + bankAccount + "-compact2.png"
                + "?amount=" + order.getTotal_price().toBigInteger()
                + "&addInfo=" + order.getOrderCode();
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
