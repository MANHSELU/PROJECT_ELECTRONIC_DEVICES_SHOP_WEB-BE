package Services.cash;

import Util.InputRules;
import DTO.CancelReceiptDTO;
import DTO.PaymentReceiptDTO;
import DTO.PaymentReceiptPageDTO;
import DTO.ReceiptRequestDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.PaymentReceiptService;
import Mapper.CashReceiptMapper;
import Model.CashShift;
import Model.Order;
import Model.PaymentReceipt;
import Model.Users;
import Repository.cash.CashShiftRepository;
import Repository.cash.PaymentReceiptRepository;
import Repository.product.OrderRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class PaymentReceiptServiceImpl implements PaymentReceiptService {
    private static final String LEGACY_DEPOSIT_NOTE = "Tiền cọc ghi nhận trước khi có phiếu thu";
    private static final String PAID_BEFORE_NOTE = "Đã thanh toán trước đó";
    private static final String COLLECT_NOTE = "Thu đủ tiền đơn hàng";

    @Autowired
    private PaymentReceiptRepository receiptRepository;
    @Autowired
    private CashShiftRepository shiftRepository;
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private CashReceiptMapper cashReceiptMapper;

    @Override
    @Transactional(readOnly = true)
    public List<PaymentReceiptDTO> getOrderReceipts(int orderId) {
        Order order = findOrder(orderId);
        List<PaymentReceipt> receipts = receiptRepository.findByOrderId(order.getOrder_id());
        return cashReceiptMapper.toReceiptDTOList(receipts);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentReceiptDTO getReceipt(int id) {
        return cashReceiptMapper.toReceiptDTO(findReceipt(id));
    }

    @Override
    @Transactional
    public PaymentReceiptDTO createReceipt(int orderId, ReceiptRequestDTO request, String actorEmail) {
        if (request == null || request.getType() == null || request.getMethod() == null) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_REQUEST_INVALID);
        }
        BigDecimal amount = request.getAmount();
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_AMOUNT_INVALID);
        }
        InputRules.requireBigMoney(amount, "Số tiền");
        Order order = findOrder(orderId);
        String note = InputRules.optionalText(request.getNote(), "Ghi chú", InputRules.MAX_NOTE);
        if (request.getType() == PaymentReceipt.Type.REFUND) {
            checkRefund(order, amount, note);
        } else {
            checkIncome(order, amount);
        }
        Users actor = findActor(actorEmail);
        CashShift shift = requireShiftForMethod(actor, request.getMethod());

        convertLegacyDeposit(order, actor);
        PaymentReceipt receipt = saveReceipt(order, request.getType(), request.getMethod(), amount, note, shift, actor);
        syncOrderMoney(order);
        return cashReceiptMapper.toReceiptDTO(receipt);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentReceiptPageDTO searchReceipts(LocalDate fromDate, LocalDate toDate, PaymentReceipt.Method method,
                                                PaymentReceipt.Type type, Integer staffId, String keyword,
                                                int page, int size) {
        int staffFilter = 0;
        if (staffId != null) {
            staffFilter = staffId;
        }
        LocalDateTime fromTime = null;
        if (fromDate != null) {
            fromTime = fromDate.atStartOfDay();
        }
        LocalDateTime toTime = null;
        if (toDate != null) {
            toTime = toDate.plusDays(1).atStartOfDay();
        }
        String pattern = null;
        if (keyword != null && !keyword.trim().isEmpty()) {
            pattern = "%" + keyword.trim().toLowerCase() + "%";
        }
        Page<PaymentReceipt> receiptPage = receiptRepository.search(method, type, staffFilter, fromTime, toTime,
                pattern, PageRequest.of(fixPage(page), fixSize(size)));
        List<PaymentReceipt> allReceipts = receiptRepository.searchAll(method, type, staffFilter, fromTime, toTime,
                pattern);

        PaymentReceiptPageDTO dto = new PaymentReceiptPageDTO();
        dto.setItems(cashReceiptMapper.toReceiptDTOList(receiptPage.getContent()));
        dto.setPage(receiptPage.getNumber());
        dto.setSize(receiptPage.getSize());
        dto.setTotalElements(receiptPage.getTotalElements());
        dto.setTotalPages(receiptPage.getTotalPages());
        fillTotals(dto, allReceipts);
        return dto;
    }

    @Override
    @Transactional
    public PaymentReceiptDTO cancelReceipt(int id, CancelReceiptDTO request, String actorEmail) {
        String reason = null;
        if (request != null) {
            reason = InputRules.optionalText(request.getReason(), "Lý do", InputRules.MAX_NOTE);
        }
        if (reason == null) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_CANCEL_REASON_REQUIRED);
        }
        PaymentReceipt receipt = findReceipt(id);
        if (receipt.isCancelledReceipt()) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_ALREADY_CANCELLED);
        }
        CashShift shift = receipt.getShift();
        if (shift != null && shift.getStatus() == CashShift.Status.CLOSED) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_SHIFT_CLOSED);
        }
        receipt.setCancelled(true);
        receipt.setCancelReason(reason);
        receipt.setCancelledAt(LocalDateTime.now());
        receipt.setCancelledBy(findActor(actorEmail));
        receiptRepository.save(receipt);
        syncOrderMoney(receipt.getOrder());
        return cashReceiptMapper.toReceiptDTO(receipt);
    }

    @Override
    public CashShift requireShiftForMethod(Users actor, PaymentReceipt.Method method) {
        CashShift shift = findOpenShift(actor);
        if (method == PaymentReceipt.Method.CASH && shift == null) {
            throw new AppException(ErrorCode.CASH_SHIFT_REQUIRED);
        }
        return shift;
    }

    @Override
    @Transactional
    public void addDeposit(Order order, BigDecimal amount, PaymentReceipt.Method method, CashShift shift, Users actor) {
        saveReceipt(order, PaymentReceipt.Type.DEPOSIT, method, amount, "Tiền cọc khi lên đơn", shift, actor);
        syncOrderMoney(order);
    }

    @Override
    @Transactional
    public void collectRemaining(Order order, PaymentReceipt.Method method, String note, String actorEmail) {
        BigDecimal remaining = calculateRemaining(order);
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        PaymentReceipt.Method collectMethod = method;
        if (collectMethod == null) {
            collectMethod = defaultMethodOf(order);
        }
        Users actor = findActor(actorEmail);
        CashShift shift = requireShiftForMethod(actor, collectMethod);
        String collectNote = trimOrNull(note);
        if (collectNote == null) {
            collectNote = COLLECT_NOTE;
        }
        convertLegacyDeposit(order, actor);
        saveReceipt(order, PaymentReceipt.Type.COLLECT, collectMethod, remaining, collectNote, shift, actor);
        syncOrderMoney(order);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean hasReceipts(int orderId) {
        return receiptRepository.countByOrderId(orderId) > 0;
    }

    private void checkRefund(Order order, BigDecimal amount, String note) {
        if (note == null) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_REFUND_REASON_REQUIRED);
        }
        BigDecimal paid = calculateReceiptPaid(order);
        if (amount.compareTo(paid) > 0) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_REFUND_TOO_MUCH);
        }
    }

    private void checkIncome(Order order, BigDecimal amount) {
        if (order.getStatus() == Order.Status.CANCELLED) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_ORDER_CANCELLED);
        }
        BigDecimal remaining = calculateRemaining(order);
        if (amount.compareTo(remaining) > 0) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_OVERPAY);
        }
    }

    private BigDecimal calculateRemaining(Order order) {
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            return BigDecimal.ZERO;
        }
        BigDecimal total = zeroIfNull(order.getTotal_price());
        BigDecimal remaining = total.subtract(calculateReceiptPaid(order));
        if (remaining.compareTo(BigDecimal.ZERO) < 0) {
            return BigDecimal.ZERO;
        }
        return remaining;
    }

    private BigDecimal calculateReceiptPaid(Order order) {
        List<PaymentReceipt> receipts = receiptRepository.findByOrderId(order.getOrder_id());
        if (receipts.isEmpty()) {
            if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
                return zeroIfNull(order.getTotal_price());
            }
            return zeroIfNull(order.getDepositAmount());
        }
        BigDecimal paid = BigDecimal.ZERO;
        for (PaymentReceipt receipt : receipts) {
            if (receipt.isCancelledReceipt()) {
                continue;
            }
            if (receipt.getType() == PaymentReceipt.Type.REFUND) {
                paid = paid.subtract(receipt.getAmount());
            } else {
                paid = paid.add(receipt.getAmount());
            }
        }
        return paid;
    }

    private void convertLegacyDeposit(Order order, Users actor) {
        boolean noReceipts = receiptRepository.countByOrderId(order.getOrder_id()) == 0;
        if (noReceipts && order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            saveReceipt(order, PaymentReceipt.Type.COLLECT, defaultMethodOf(order), zeroIfNull(order.getTotal_price()),
                    PAID_BEFORE_NOTE, null, actor);
            return;
        }
        BigDecimal legacyDeposit = zeroIfNull(order.getDepositAmount());
        if (legacyDeposit.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        if (receiptRepository.countByOrderId(order.getOrder_id()) > 0) {
            return;
        }
        saveReceipt(order, PaymentReceipt.Type.DEPOSIT, defaultMethodOf(order), legacyDeposit,
                LEGACY_DEPOSIT_NOTE, null, actor);
    }

    private PaymentReceipt.Method defaultMethodOf(Order order) {
        if (order.getPaymentMethod() == Order.PaymentMethod.CASH) {
            return PaymentReceipt.Method.CASH;
        }
        return PaymentReceipt.Method.BANK_TRANSFER;
    }

    private PaymentReceipt saveReceipt(Order order, PaymentReceipt.Type type, PaymentReceipt.Method method,
                                       BigDecimal amount, String note, CashShift shift, Users actor) {
        LocalDateTime now = LocalDateTime.now();
        PaymentReceipt receipt = new PaymentReceipt();
        receipt.setCode(generateCode(type, now));
        receipt.setOrder(order);
        receipt.setType(type);
        receipt.setMethod(method);
        receipt.setAmount(amount);
        receipt.setNote(note);
        receipt.setShift(shift);
        receipt.setCreatedBy(actor);
        receipt.setCreatedAt(now);
        receipt.setCancelled(false);
        return receiptRepository.save(receipt);
    }

    private void syncOrderMoney(Order order) {
        List<PaymentReceipt> receipts = receiptRepository.findByOrderId(order.getOrder_id());
        BigDecimal deposit = BigDecimal.ZERO;
        BigDecimal paid = BigDecimal.ZERO;
        BigDecimal collected = BigDecimal.ZERO;
        boolean hasRefund = false;
        for (PaymentReceipt receipt : receipts) {
            if (receipt.isCancelledReceipt()) {
                continue;
            }
            if (receipt.getType() == PaymentReceipt.Type.DEPOSIT) {
                deposit = deposit.add(receipt.getAmount());
                paid = paid.add(receipt.getAmount());
                collected = collected.add(receipt.getAmount());
            } else if (receipt.getType() == PaymentReceipt.Type.COLLECT) {
                paid = paid.add(receipt.getAmount());
                collected = collected.add(receipt.getAmount());
            } else {
                paid = paid.subtract(receipt.getAmount());
                hasRefund = true;
            }
        }
        order.setDepositAmount(deposit);
        order.setPaidAmount(paid);
        updatePaymentStatus(order, paid, collected, hasRefund);
        orderRepository.save(order);
    }

    private void updatePaymentStatus(Order order, BigDecimal paid, BigDecimal collected, boolean hasRefund) {
        BigDecimal total = zeroIfNull(order.getTotal_price());
        boolean paidEnough = total.compareTo(BigDecimal.ZERO) > 0 && paid.compareTo(total) >= 0;
        if (paidEnough) {
            order.setPaymentStatus(Order.PaymentStatus.PAID);
            return;
        }
        if (paid.compareTo(BigDecimal.ZERO) <= 0 && hasRefund) {
            order.setPaymentStatus(Order.PaymentStatus.REFUNDED);
            return;
        }
        if (order.getStatus() == Order.Status.DELIVERED && hasRefund && collected.compareTo(total) >= 0) {
            order.setPaymentStatus(Order.PaymentStatus.PAID);
            return;
        }
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID
                || order.getPaymentStatus() == Order.PaymentStatus.REFUNDED) {
            order.setPaymentStatus(Order.PaymentStatus.UNPAID);
        }
    }

    private void fillTotals(PaymentReceiptPageDTO dto, List<PaymentReceipt> receipts) {
        BigDecimal cashIn = BigDecimal.ZERO;
        BigDecimal cashOut = BigDecimal.ZERO;
        BigDecimal bankIn = BigDecimal.ZERO;
        BigDecimal bankOut = BigDecimal.ZERO;
        int count = 0;
        for (PaymentReceipt receipt : receipts) {
            if (receipt.isCancelledReceipt()) {
                continue;
            }
            count++;
            boolean isRefund = receipt.getType() == PaymentReceipt.Type.REFUND;
            boolean isCash = receipt.getMethod() == PaymentReceipt.Method.CASH;
            if (isCash && isRefund) {
                cashOut = cashOut.add(receipt.getAmount());
            } else if (isCash) {
                cashIn = cashIn.add(receipt.getAmount());
            } else if (isRefund) {
                bankOut = bankOut.add(receipt.getAmount());
            } else {
                bankIn = bankIn.add(receipt.getAmount());
            }
        }
        dto.setCashIn(cashIn);
        dto.setCashOut(cashOut);
        dto.setBankIn(bankIn);
        dto.setBankOut(bankOut);
        dto.setReceiptCount(count);
    }

    private String generateCode(PaymentReceipt.Type type, LocalDateTime now) {
        String prefix = "PT";
        if (type == PaymentReceipt.Type.REFUND) {
            prefix = "PC";
        }
        prefix = prefix + now.format(DateTimeFormatter.ofPattern("yyMMdd"));
        long count = receiptRepository.countByCodeStartingWith(prefix);
        return prefix + String.format("%03d", count + 1);
    }

    private CashShift findOpenShift(Users actor) {
        if (actor == null) {
            return null;
        }
        List<CashShift> shifts = shiftRepository.findByStaffAndStatus(actor.getUser_id(), CashShift.Status.OPEN);
        if (shifts.isEmpty()) {
            return null;
        }
        return shifts.get(0);
    }

    private Order findOrder(int orderId) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        return order;
    }

    private PaymentReceipt findReceipt(int id) {
        PaymentReceipt receipt = receiptRepository.findById(id).orElse(null);
        if (receipt == null) {
            throw new AppException(ErrorCode.PAYMENT_RECEIPT_NOT_FOUND);
        }
        return receipt;
    }

    private Users findActor(String email) {
        Users actor = userRepository.findByEmail(email);
        if (actor == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return actor;
    }

    private BigDecimal zeroIfNull(BigDecimal value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        return value;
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

    private int fixPage(int page) {
        if (page < 0) {
            return 0;
        }
        return page;
    }

    private int fixSize(int size) {
        if (size < 1) {
            return 20;
        }
        if (size > 100) {
            return 100;
        }
        return size;
    }
}
