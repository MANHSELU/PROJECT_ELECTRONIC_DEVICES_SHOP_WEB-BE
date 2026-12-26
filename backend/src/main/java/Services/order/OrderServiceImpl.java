package Services.order;

import Util.InputRules;
import DTO.BankInfoDTO;
import DTO.CreateOrderDTO;
import DTO.OrderDTO;
import DTO.OrderPageDTO;
import DTO.PaymentInfoDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.OrderService;
import Interface.SettingsService;
import Interface.StockLedgerService;
import Interface.VoucherService;
import Mapper.OrderMapper;
import Model.Address;
import Model.Order;
import Model.OrderDetail;
import Model.PriceTier;
import Model.Products;
import Model.Shopping_Cart;
import Model.StockMovement;
import Model.Users;
import Repository.product.OrderDetailRepository;
import Repository.product.OrderRepository;
import Repository.product.OrderStatusHistoryRepository;
import Repository.product.PriceTierRepository;
import Repository.product.ProductRepository;
import Repository.product.ShoppingCartRepository;
import Repository.user.AddressRepository;
import Repository.user.UserRepository;
import Util.OrderSpecs;
import Util.OrderStatusRules;
import Util.PriceCalculator;
import org.springframework.beans.factory.annotation.Autowired;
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
    @Autowired
    private StockLedgerService stockLedgerService;

    @Autowired
    private SettingsService settingsService;
    @Autowired
    private VoucherService voucherService;
    @Autowired
    private AddressRepository addressRepository;

    @Override
    @Transactional
    public OrderDTO createOrder(String email, CreateOrderDTO request) {
        validateRequest(request);
        Users user = findUser(email);
        // Có addressId thì lấy thông tin nhận hàng từ sổ địa chỉ của người đặt
        fillFromAddress(user, request);
        List<Shopping_Cart> cartLines = shoppingCartRepository.FindListByUser_Id(user.getUser_id());
        if (cartLines == null || cartLines.isEmpty()) {
            throw new AppException(ErrorCode.CART_EMPTY);
        }
        List<OrderDetail> details = new ArrayList<>();
        BigDecimal subtotal = buildDetails(cartLines, details);
        BigDecimal discount = BigDecimal.ZERO;
        if (!isBlank(request.getVoucherCode())) {
            discount = voucherService.applyVoucher(request.getVoucherCode(), subtotal);
        }
        Order order = buildOrder(user, request, subtotal, discount);
        orderRepository.save(order);
        takeStock(order, details, user.getEmail());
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
        if (order.getSource() == Order.Source.STAFF) {
            throw new AppException(ErrorCode.ORDER_CANNOT_CANCEL);
        }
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
        BankInfoDTO bank = settingsService.getBank();
        PaymentInfoDTO info = new PaymentInfoDTO();
        info.setBankName(bank.getName());
        info.setAccountNumber(bank.getAccount());
        info.setAccountOwner(bank.getOwner());
        info.setTransferContent(order.getOrderCode());
        info.setAmount(order.getTotal_price());
        info.setQrImageUrl(buildQrUrl(order));
        return info;
    }

    // Kiểm tra dữ liệu người dùng gửi lên
    private void validateRequest(CreateOrderDTO request) {
        if (request == null || request.getPaymentMethod() == null) {
            throw new AppException(ErrorCode.INVALID_ORDER_INFO);
        }
        if (request.getPaymentMethod() == Order.PaymentMethod.CASH) {
            throw new AppException(ErrorCode.INVALID_ORDER_INFO);
        }
        if (request.getAddressId() != null) {
            return;
        }
        if (isBlank(request.getReceiverName()) || isBlank(request.getShippingAddress())) {
            throw new AppException(ErrorCode.INVALID_ORDER_INFO);
        }
        if (!OrderStatusRules.isValidPhone(request.getReceiverPhone())) {
            throw new AppException(ErrorCode.INVALID_PHONE);
        }
        InputRules.requireText(request.getReceiverName(), "Tên người nhận", InputRules.MIN_NAME, InputRules.MAX_NAME);
        InputRules.requireText(request.getShippingAddress(), "Địa chỉ giao hàng", InputRules.MIN_ADDRESS, InputRules.MAX_LINE_TEXT);
    }

    // Địa chỉ phải thuộc về chính người đặt, nếu không coi như không tìm thấy
    private void fillFromAddress(Users user, CreateOrderDTO request) {
        if (request.getAddressId() == null) {
            return;
        }
        Address address = addressRepository.findById(request.getAddressId()).orElse(null);
        if (address == null || address.getUser().getUser_id() != user.getUser_id()) {
            throw new AppException(ErrorCode.ADDRESS_NOT_FOUND);
        }
        request.setReceiverName(address.getReceiverName());
        request.setReceiverPhone(address.getPhone());
        request.setShippingAddress(address.getAddressLine());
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

    private BigDecimal buildDetails(List<Shopping_Cart> cartLines, List<OrderDetail> details) {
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
            if (product.getQuantity() < quantity) {
                throw new AppException(ErrorCode.OUT_OF_STOCK);
            }
            OrderDetail detail = new OrderDetail();
            detail.setProduct(product);
            detail.setQuantity(quantity);
            detail.setPrice(unitPrice);
            detail.setWarrantyMonths(product.getWarrantyMonths());
            detail.setLineType(OrderDetail.LineType.STOCK);
            detail.setName(product.getProduct_name());
            detail.setFulfillment(OrderDetail.Fulfillment.RESERVED);
            details.add(detail);
            subtotal = subtotal.add(unitPrice.multiply(BigDecimal.valueOf(quantity)));
        }
        return subtotal;
    }

    private void takeStock(Order order, List<OrderDetail> details, String email) {
        for (OrderDetail detail : details) {
            boolean taken = stockLedgerService.decrease(detail.getProduct(), detail.getQuantity(),
                    StockMovement.Type.SALE, "ORDER", order.getOrder_id(), email,
                    "Bán hàng đơn " + order.getOrderCode());
            if (!taken) {
                throw new AppException(ErrorCode.OUT_OF_STOCK);
            }
        }
    }

    private Order buildOrder(Users user, CreateOrderDTO request, BigDecimal subtotal, BigDecimal discount) {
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
        order.setSource(Order.Source.WEB);
        order.setCustomerName(request.getReceiverName().trim());
        order.setCustomerPhone(request.getReceiverPhone());
        order.setDepositAmount(BigDecimal.ZERO);
        order.setShippingFee(fee);
        // Tổng = tiền hàng - giảm giá + phí ship (phí ship không được giảm)
        order.setDiscountAmount(discount);
        if (!isBlank(request.getVoucherCode())) {
            order.setVoucherCode(request.getVoucherCode().trim().toUpperCase());
        }
        order.setTotal_price(subtotal.subtract(discount).add(fee));
        order.setOrder_Date(now);
        order.setCreatedAt(now);
        order.setOrderCode(generateOrderCode(now));
        return order;
    }

    // Miễn phí ship khi tiền hàng đạt ngưỡng
    private BigDecimal calculateShippingFee(BigDecimal subtotal) {
        if (subtotal.compareTo(settingsService.getFreeShipThreshold()) >= 0) {
            return BigDecimal.ZERO;
        }
        return settingsService.getShippingFee();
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
        if (order == null || order.getUsers() == null || order.getUsers().getUser_id() != user.getUser_id()) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        return order;
    }

    private OrderDTO toOrderDTO(Order order) {
        return orderMapper.toOrderDTO(order, historyRepository.findByOrderOrderByChangedAtAsc(order));
    }

    // Lưu ý: định dạng URL VietQR này cần được kiểm tra lại với tài liệu VietQR
    private String buildQrUrl(Order order) {
        BankInfoDTO bank = settingsService.getBank();
        return "https://img.vietqr.io/image/" + bank.getName() + "-" + bank.getAccount() + "-compact2.png"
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
