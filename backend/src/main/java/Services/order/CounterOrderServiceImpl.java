package Services.order;

import Util.OrderSpecs;
import DTO.CounterOrderRequestDTO;
import DTO.CustomerLookupDTO;
import DTO.OrderDTO;
import DTO.TodoDTO;
import DTO.UpdateCounterOrderDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.CounterOrderService;
import Interface.PaymentReceiptService;
import Interface.QuoteService;
import Interface.StockLedgerService;
import Mapper.OrderMapper;
import Mapper.ProcurementMapper;
import Model.CashShift;
import Model.Order;
import Model.OrderDetail;
import Model.PaymentReceipt;
import Model.ProcurementItem;
import Model.Products;
import Model.Quote;
import Model.QuoteLine;
import Model.StockMovement;
import Model.Users;
import Repository.product.OrderRepository;
import Repository.product.OrderStatusHistoryRepository;
import Repository.product.ProcurementItemRepository;
import Repository.product.ProductRepository;
import Repository.quote.QuoteLineRepository;
import Repository.quote.QuoteRepository;
import Repository.user.UserRepository;
import Util.InputRules;
import Util.OrderStatusRules;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class CounterOrderServiceImpl implements CounterOrderService {
    private static final String CREATED_NOTE = "Tạo đơn tại quầy";
    private static final int CUSTOMER_LOOKUP_LIMIT = 10;

    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private OrderStatusHistoryRepository historyRepository;
    @Autowired
    private ProcurementItemRepository procurementItemRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private StockLedgerService stockLedgerService;
    @Autowired
    private QuoteService quoteService;
    @Autowired
    private QuoteRepository quoteRepository;
    @Autowired
    private QuoteLineRepository quoteLineRepository;
    @Autowired
    private OrderCancelService orderCancelService;
    @Autowired
    private OrderEmailService orderEmailService;
    @Autowired
    private OrderLineService orderLineService;
    @Autowired
    private OrderMapper orderMapper;
    @Autowired
    private ProcurementMapper procurementMapper;
    @Autowired
    private PaymentReceiptService paymentReceiptService;

    @Override
    @Transactional
    public OrderDTO createCounterOrder(String actorEmail, CounterOrderRequestDTO request) {
        validateRequest(request);
        Users actor = userRepository.findByEmail(actorEmail);
        Quote quote = quoteRepository.findById(request.getQuoteId()).orElse(null);
        if (quote == null) {
            throw new AppException(ErrorCode.QUOTE_NOT_FOUND);
        }
        List<OrderDetail> lines = buildLines(quoteLineRepository.findLinesOfQuote(quote.getId()));

        BigDecimal subtotal = BigDecimal.ZERO;
        for (OrderDetail line : lines) {
            subtotal = subtotal.add(line.getPrice().multiply(BigDecimal.valueOf(line.getQuantity())));
        }
        BigDecimal shippingFee = moneyOrZero(request.getShippingFee());
        BigDecimal deposit = moneyOrZero(request.getDepositAmount());
        if (shippingFee.compareTo(BigDecimal.ZERO) < 0 || deposit.compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.COUNTER_ORDER_AMOUNT_INVALID);
        }
        InputRules.requireMoney(shippingFee, "Phí ship");
        InputRules.requireMoney(deposit, "Tiền cọc");
        checkShippingFee(request.isPickupAtStore(), shippingFee);
        BigDecimal total = subtotal.add(shippingFee);
        if (deposit.compareTo(total) > 0) {
            throw new AppException(ErrorCode.COUNTER_ORDER_AMOUNT_INVALID);
        }
        PaymentReceipt.Method depositMethod = request.getDepositMethod();
        if (depositMethod == null) {
            depositMethod = PaymentReceipt.Method.CASH;
        }
        CashShift depositShift = null;
        boolean hasDeposit = deposit.compareTo(BigDecimal.ZERO) > 0;
        if (hasDeposit) {
            depositShift = paymentReceiptService.requireShiftForMethod(actor, depositMethod);
        }

        Order order = buildOrder(request, actor, quote, shippingFee, deposit, total);
        quoteService.markOrdered(quote.getId(), order);
        order.setCustomerPhone(InputRules.requirePhone(quote.getCustomerPhone()));
        order.setReceiverPhone(order.getCustomerPhone());
        orderRepository.save(order);

        List<OrderDetail> savedLines = new ArrayList<>();
        for (OrderDetail line : lines) {
            reserveLine(order, line, savedLines, actorEmail);
        }
        order.setOrderDetails(savedLines);

        Order.Status startStatus = decideStartStatus(order, savedLines);
        order.setStatus(startStatus);
        orderRepository.save(order);
        orderCancelService.writeHistory(order, Order.Status.PENDING, startStatus, actorEmail, CREATED_NOTE);
        if (hasDeposit) {
            paymentReceiptService.addDeposit(order, deposit, depositMethod, depositShift, actor);
        }
        orderEmailService.sendOrderCreated(order);
        return toOrderDTO(order);
    }

    @Override
    @Transactional
    public OrderDTO updateCounterOrder(int orderId, UpdateCounterOrderDTO request, String actorEmail) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        if (order.getSource() != Order.Source.STAFF) {
            throw new AppException(ErrorCode.ORDER_NOT_STAFF);
        }
        if (order.getStatus() == Order.Status.CANCELLED || order.getStatus() == Order.Status.DELIVERED) {
            throw new AppException(ErrorCode.ORDER_NOT_EDITABLE);
        }
        if (request == null) {
            return toOrderDTO(order);
        }

        if (request.getPaymentMethod() != null) {
            if (!isCounterPaymentMethod(request.getPaymentMethod())) {
                throw new AppException(ErrorCode.COUNTER_ORDER_PAYMENT_INVALID);
            }
            if (request.getPaymentMethod() != order.getPaymentMethod()) {
                boolean pickup = order.isPickupAtStore();
                if (request.getPickupAtStore() != null) {
                    pickup = request.getPickupAtStore();
                }
                checkPaymentForDelivery(pickup, request.getPaymentMethod());
            }
            order.setPaymentMethod(request.getPaymentMethod());
        }
        if (request.getDepositAmount() != null) {
            BigDecimal deposit = request.getDepositAmount();
            if (deposit.compareTo(BigDecimal.ZERO) < 0 || deposit.compareTo(order.getTotal_price()) > 0) {
                throw new AppException(ErrorCode.COUNTER_ORDER_AMOUNT_INVALID);
            }
            if (isDepositChanged(order, deposit)) {
                if (paymentReceiptService.hasReceipts(order.getOrder_id())) {
                    throw new AppException(ErrorCode.DEPOSIT_LOCKED_BY_RECEIPTS);
                }
                order.setDepositAmount(deposit);
            }
        }
        if (request.getNote() != null) {
            order.setNote(InputRules.optionalText(request.getNote(), "Ghi chú", InputRules.MAX_NOTE));
        }

        boolean pickupAtStore = order.isPickupAtStore();
        if (request.getPickupAtStore() != null) {
            pickupAtStore = request.getPickupAtStore();
        }
        if (pickupAtStore != order.isPickupAtStore()) {
            checkPaymentForDelivery(pickupAtStore, order.getPaymentMethod());
        }
        String shippingAddress = order.getShippingAddress();
        if (request.getShippingAddress() != null) {
            shippingAddress = trimOrNull(request.getShippingAddress());
        }
        if (!pickupAtStore && shippingAddress == null) {
            throw new AppException(ErrorCode.COUNTER_ORDER_ADDRESS_REQUIRED);
        }
        if (!pickupAtStore && !shippingAddress.equals(order.getShippingAddress())) {
            checkAddress(shippingAddress);
        }
        order.setPickupAtStore(pickupAtStore);
        order.setShippingAddress(shippingAddress);

        Order.Status oldStatus = order.getStatus();
        if (request.getNeedsAssembly() != null && request.getNeedsAssembly() != order.isNeedsAssembly()) {
            changeNeedsAssembly(order, request.getNeedsAssembly());
        }
        orderRepository.save(order);

        if (order.getStatus() != oldStatus) {
            orderCancelService.writeHistory(order, oldStatus, order.getStatus(), actorEmail, "Đổi tùy chọn lắp ráp");
            orderEmailService.sendStatusChanged(order, null);
        }
        return toOrderDTO(order);
    }

    @Override
    @Transactional(readOnly = true)
    public TodoDTO getTodo() {
        List<Order.Status> waitingStock = new ArrayList<>();
        waitingStock.add(Order.Status.WAITING_STOCK);
        List<Order.Status> ready = new ArrayList<>();
        ready.add(Order.Status.READY);
        List<Order.Status> assembly = new ArrayList<>();
        assembly.add(Order.Status.WAITING_ASSEMBLY);
        assembly.add(Order.Status.ASSEMBLING);
        List<ProcurementItem.Status> open = new ArrayList<>();
        open.add(ProcurementItem.Status.NEED_ORDER);
        open.add(ProcurementItem.Status.ASKED);
        open.add(ProcurementItem.Status.ORDERED);

        TodoDTO dto = new TodoDTO();
        dto.setWebOrdersPending(orderRepository.countByStatusAndSource(Order.Status.PENDING, Order.Source.WEB));
        dto.setOrdersWaitingStock(orderRepository.countByStatuses(waitingStock));
        dto.setProcurementsOpen(procurementItemRepository.countByStatuses(open));
        dto.setOrdersReady(orderRepository.countByStatuses(ready));
        dto.setOrdersNeedRefund(orderRepository.count(OrderSpecs.needRefund()));
        dto.setAssemblyQueue(orderRepository.countByStatuses(assembly));
        return dto;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CustomerLookupDTO> searchCustomers(String keyword) {
        String pattern = "%";
        if (keyword != null && !keyword.trim().isEmpty()) {
            pattern = "%" + keyword.trim().toLowerCase() + "%";
        }
        List<Users> users = userRepository.searchByRole(Users.Role.MEMBER, pattern,
                PageRequest.of(0, CUSTOMER_LOOKUP_LIMIT));
        List<CustomerLookupDTO> result = new ArrayList<>();
        for (Users user : users) {
            result.add(procurementMapper.toCustomerDTO(user));
        }
        return result;
    }

    private void validateRequest(CounterOrderRequestDTO request) {
        if (request == null || request.getQuoteId() == null) {
            throw new AppException(ErrorCode.COUNTER_ORDER_QUOTE_REQUIRED);
        }
        if (!isCounterPaymentMethod(request.getPaymentMethod())) {
            throw new AppException(ErrorCode.COUNTER_ORDER_PAYMENT_INVALID);
        }
        if (!request.isPickupAtStore()) {
            if (isBlank(request.getShippingAddress())) {
                throw new AppException(ErrorCode.COUNTER_ORDER_ADDRESS_REQUIRED);
            }
            checkAddress(request.getShippingAddress());
        }
        checkPaymentForDelivery(request.isPickupAtStore(), request.getPaymentMethod());
        InputRules.optionalText(request.getNote(), "Ghi chú", InputRules.MAX_NOTE);
    }

    private void checkAddress(String address) {
        InputRules.requireText(address, "Địa chỉ giao hàng", InputRules.MIN_ADDRESS, InputRules.MAX_LINE_TEXT);
    }

    private void checkPaymentForDelivery(boolean pickupAtStore, Order.PaymentMethod method) {
        if (pickupAtStore && method == Order.PaymentMethod.COD) {
            throw new AppException(ErrorCode.COUNTER_ORDER_DELIVERY_INVALID, "Khách nhận tại cửa hàng thì không thu hộ khi giao (COD)");
        }
        if (!pickupAtStore && method == Order.PaymentMethod.CASH) {
            throw new AppException(ErrorCode.COUNTER_ORDER_DELIVERY_INVALID, "Giao tận nơi thì không chọn tiền mặt tại cửa hàng");
        }
    }

    private void checkShippingFee(boolean pickupAtStore, BigDecimal shippingFee) {
        if (pickupAtStore && shippingFee.signum() > 0) {
            throw new AppException(ErrorCode.COUNTER_ORDER_DELIVERY_INVALID, "Khách nhận tại cửa hàng thì phí ship bằng 0");
        }
        if (shippingFee.compareTo(InputRules.MAX_SHIPPING_FEE) > 0) {
            throw new AppException(ErrorCode.INPUT_INVALID, "Phí ship tối đa 10 triệu đồng");
        }
    }

    private boolean isCounterPaymentMethod(Order.PaymentMethod method) {
        return method == Order.PaymentMethod.CASH
                || method == Order.PaymentMethod.COD
                || method == Order.PaymentMethod.BANK_TRANSFER;
    }

    private List<OrderDetail> buildLines(List<QuoteLine> quoteLines) {
        if (quoteLines.isEmpty()) {
            throw new AppException(ErrorCode.COUNTER_ORDER_LINES_REQUIRED);
        }
        List<OrderDetail> lines = new ArrayList<>();
        for (QuoteLine quoteLine : quoteLines) {
            OrderDetail line = new OrderDetail();
            line.setLineType(OrderDetail.LineType.valueOf(quoteLine.getLineType().name()));
            line.setProduct(quoteLine.getProduct());
            line.setName(quoteLine.getName());
            line.setSpec(quoteLine.getSpec());
            line.setQuantity(quoteLine.getQuantity());
            line.setPrice(quoteLine.getUnitPrice());
            line.setWarrantyMonths(quoteLine.getWarrantyMonths());
            lines.add(line);
        }
        return lines;
    }

    private Order buildOrder(CounterOrderRequestDTO request, Users actor, Quote quote,
                             BigDecimal shippingFee, BigDecimal deposit, BigDecimal total) {
        Users customer = quote.getCustomer();
        String customerName = quote.getCustomerName();
        String customerPhone = quote.getCustomerPhone();
        String shippingAddress = null;
        if (!request.isPickupAtStore()) {
            shippingAddress = request.getShippingAddress().trim();
        }
        LocalDateTime now = LocalDateTime.now();
        Order order = new Order();
        order.setUsers(customer);
        order.setSource(Order.Source.STAFF);
        order.setCreatedBy(actor);
        order.setStatus(Order.Status.PENDING);
        order.setCustomerName(customerName);
        order.setCustomerPhone(customerPhone);
        order.setReceiverName(customerName);
        order.setReceiverPhone(customerPhone);
        order.setPickupAtStore(request.isPickupAtStore());
        order.setShippingAddress(shippingAddress);
        order.setPaymentMethod(request.getPaymentMethod());
        order.setPaymentStatus(Order.PaymentStatus.UNPAID);
        order.setShippingFee(shippingFee);
        order.setDiscountAmount(BigDecimal.ZERO);
        order.setDepositAmount(deposit);
        order.setTotal_price(total);
        order.setNeedsAssembly(request.isNeedsAssembly());
        order.setNote(trimOrNull(request.getNote()));
        order.setOrder_Date(now);
        order.setCreatedAt(now);
        order.setOrderCode(generateOrderCode(now));
        return order;
    }

    private void reserveLine(Order order, OrderDetail line, List<OrderDetail> savedLines, String actorEmail) {
        if (line.getLineType() == OrderDetail.LineType.CUSTOM) {
            OrderDetail toOrderLine = copyLine(order, line, line.getQuantity(), OrderDetail.Fulfillment.TO_ORDER);
            savedLines.add(toOrderLine);
            createProcurement(order, toOrderLine);
            return;
        }
        int wanted = line.getQuantity();
        int reserved = takeAvailableStock(order, line.getProduct(), wanted, actorEmail);
        if (reserved > 0) {
            OrderDetail reservedLine = copyLine(order, line, reserved, OrderDetail.Fulfillment.RESERVED);
            savedLines.add(reservedLine);
        }
        int missing = wanted - reserved;
        if (missing > 0) {
            OrderDetail toOrderLine = copyLine(order, line, missing, OrderDetail.Fulfillment.TO_ORDER);
            savedLines.add(toOrderLine);
            createProcurement(order, toOrderLine);
        }
    }

    private int takeAvailableStock(Order order, Products product, int wanted, String actorEmail) {
        Integer stock = productRepository.findQuantityById(product.getProduct_id());
        if (stock == null || stock < 1) {
            return 0;
        }
        int take = wanted;
        if (stock < take) {
            take = stock;
        }
        boolean taken = stockLedgerService.decrease(product, take, StockMovement.Type.SALE, "ORDER",
                order.getOrder_id(), actorEmail, "Bán hàng đơn " + order.getOrderCode());
        if (!taken) {
            return 0;
        }
        return take;
    }

    private OrderDetail copyLine(Order order, OrderDetail source, int quantity, OrderDetail.Fulfillment fulfillment) {
        return orderLineService.copyLine(order, source, quantity, source.getPrice(), fulfillment);
    }

    private void createProcurement(Order order, OrderDetail line) {
        orderLineService.createProcurement(order, line, null);
    }

    private Order.Status decideStartStatus(Order order, List<OrderDetail> lines) {
        for (OrderDetail line : lines) {
            if (line.getFulfillment() == OrderDetail.Fulfillment.TO_ORDER) {
                return Order.Status.WAITING_STOCK;
            }
        }
        if (order.isNeedsAssembly()) {
            return Order.Status.WAITING_ASSEMBLY;
        }
        return Order.Status.READY;
    }

    private void changeNeedsAssembly(Order order, boolean needsAssembly) {
        Order.Status status = order.getStatus();
        if (status == Order.Status.ASSEMBLING || status == Order.Status.SHIPPING) {
            throw new AppException(ErrorCode.ORDER_ASSEMBLY_LOCKED);
        }
        order.setNeedsAssembly(needsAssembly);
        if (needsAssembly && status == Order.Status.READY) {
            order.setStatus(Order.Status.WAITING_ASSEMBLY);
        }
        if (!needsAssembly && status == Order.Status.WAITING_ASSEMBLY) {
            order.setStatus(Order.Status.READY);
            order.setAssignedTechnician(null);
        }
    }

    private String generateOrderCode(LocalDateTime now) {
        String prefix = "DH" + now.format(DateTimeFormatter.ofPattern("yyyyMMdd")) + "-";
        long count = orderRepository.countByOrderCodeStartingWith(prefix);
        return prefix + String.format("%04d", count + 1);
    }

    private OrderDTO toOrderDTO(Order order) {
        return orderMapper.toOrderDTO(order, historyRepository.findByOrderOrderByChangedAtAsc(order));
    }

    private boolean isDepositChanged(Order order, BigDecimal newDeposit) {
        BigDecimal currentDeposit = moneyOrZero(order.getDepositAmount());
        return currentDeposit.compareTo(newDeposit) != 0;
    }

    private BigDecimal moneyOrZero(BigDecimal money) {
        if (money == null) {
            return BigDecimal.ZERO;
        }
        return money;
    }

    private boolean isBlank(String text) {
        return text == null || text.trim().isEmpty();
    }

    private String trimOrNull(String text) {
        if (text == null) {
            return null;
        }
        String trimmed = text.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed;
    }
}
