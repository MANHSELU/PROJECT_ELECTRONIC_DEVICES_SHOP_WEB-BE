package Services.warranty;

import Util.InputRules;
import DTO.CustomerWarrantyDTO;
import DTO.WarrantyLookupLineDTO;
import DTO.WarrantyPageDTO;
import DTO.WarrantyRequestDTO;
import DTO.WarrantyStatusRequestDTO;
import DTO.WarrantyTicketDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.WarrantyService;
import Mapper.WarrantyMapper;
import Model.Order;
import Model.OrderDetail;
import Model.Products;
import Model.Users;
import Model.WarrantyStatusHistory;
import Model.WarrantyTicket;
import Repository.product.OrderDetailRepository;
import Repository.product.OrderRepository;
import Repository.product.ProductRepository;
import Repository.user.UserRepository;
import Repository.warranty.WarrantyStatusHistoryRepository;
import Repository.warranty.WarrantyTicketRepository;
import Util.PhoneUtil;
import Util.WarrantyStatusRules;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class WarrantyServiceImpl implements WarrantyService {
    private static final String RECEIVED_NOTE = "Tiếp nhận sản phẩm bảo hành";

    @Autowired
    private WarrantyTicketRepository ticketRepository;
    @Autowired
    private WarrantyStatusHistoryRepository historyRepository;
    @Autowired
    private OrderDetailRepository orderDetailRepository;
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private WarrantyLookupHelper lookupHelper;
    @Autowired
    private WarrantyStatusHandler statusHandler;
    @Autowired
    private WarrantyMapper warrantyMapper;

    @Override
    @Transactional(readOnly = true)
    public List<WarrantyLookupLineDTO> lookup(String keyword) {
        if (isBlank(keyword)) {
            throw new AppException(ErrorCode.WARRANTY_KEYWORD_REQUIRED);
        }
        return lookupHelper.lookup(keyword);
    }

    @Override
    @Transactional(readOnly = true)
    public WarrantyPageDTO listTickets(String status, String keyword, int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new AppException(ErrorCode.WARRANTY_PAGING_INVALID);
        }
        WarrantyTicket.Status statusFilter = null;
        if (!isBlank(status)) {
            statusFilter = parseStatus(status);
            if (statusFilter == null) {
                throw new AppException(ErrorCode.WARRANTY_FILTER_INVALID);
            }
        }
        String keywordFilter = null;
        if (!isBlank(keyword)) {
            keywordFilter = "%" + keyword.trim().toLowerCase() + "%";
        }
        Page<WarrantyTicket> result = ticketRepository.search(statusFilter, keywordFilter, PageRequest.of(page, size));
        return warrantyMapper.toPageDTO(result, countByStatus());
    }

    @Override
    @Transactional(readOnly = true)
    public WarrantyTicketDTO getTicket(int id) {
        WarrantyTicket ticket = findTicket(id);
        return toDTO(ticket);
    }

    @Override
    @Transactional
    public WarrantyTicketDTO createTicket(String actorEmail, WarrantyRequestDTO request) {
        if (request == null) {
            throw new AppException(ErrorCode.WARRANTY_INFO_INVALID);
        }
        LocalDateTime now = LocalDateTime.now();
        WarrantyTicket ticket = new WarrantyTicket();
        if (request.getOrderDetailId() != null) {
            fillFromOrderLine(ticket, request.getOrderDetailId(), now);
        } else {
            ticket.setProduct(findProductOrNull(request.getProductId()));
        }
        fillTypedInfo(ticket, request);
        checkRequiredInfo(ticket);
        applyWarrantyDecision(ticket, request);

        Users actor = userRepository.findByEmail(actorEmail);
        ticket.setCode(generateCode(now));
        ticket.setStatus(WarrantyTicket.Status.RECEIVED);
        ticket.setCreatedBy(actor);
        ticket.setReceivedAt(now);
        ticket.setUpdatedAt(now);
        ticketRepository.save(ticket);
        saveHistory(ticket, null, WarrantyTicket.Status.RECEIVED, RECEIVED_NOTE, actor, now);
        return toDTO(ticket);
    }

    @Override
    @Transactional
    public WarrantyTicketDTO changeStatus(int id, String actorEmail, WarrantyStatusRequestDTO request) {
        WarrantyTicket ticket = findTicket(id);
        if (request == null || isBlank(request.getStatus())) {
            throw new AppException(ErrorCode.WARRANTY_STATUS_INVALID);
        }
        WarrantyTicket.Status target = parseStatus(request.getStatus());
        WarrantyTicket.Status from = ticket.getStatus();
        if (target == null || !WarrantyStatusRules.canMove(from, target)) {
            throw new AppException(ErrorCode.WARRANTY_STATUS_INVALID);
        }
        Users actor = userRepository.findByEmail(actorEmail);
        String note = InputRules.optionalText(request.getNote(), "Ghi chú", InputRules.MAX_NOTE);
        if (actor != null && actor.getRole() == Users.Role.TECHNICIAN) {
            checkTechnicianMove(from, target, request, note);
        }
        LocalDateTime now = LocalDateTime.now();
        statusHandler.applyTarget(ticket, target, request, note, actorEmail, now);
        ticket.setStatus(target);
        ticket.setUpdatedAt(now);
        ticketRepository.save(ticket);
        saveHistory(ticket, from, target, note, actor, now);
        return toDTO(ticket);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CustomerWarrantyDTO> listTicketsOfMyOrder(String email, int orderId) {
        Users user = userRepository.findByEmail(email);
        Order order = orderRepository.findById(orderId).orElse(null);
        if (user == null || order == null || order.getUsers() == null) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        if (order.getUsers().getUser_id() != user.getUser_id()) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        List<WarrantyTicket> tickets = ticketRepository.findByOrderId(orderId);
        List<CustomerWarrantyDTO> result = new ArrayList<>();
        for (WarrantyTicket ticket : tickets) {
            List<WarrantyStatusHistory> histories = historyRepository.findHistoryOfTicket(ticket);
            result.add(warrantyMapper.toCustomerDTO(ticket, histories));
        }
        return result;
    }

    private void fillFromOrderLine(WarrantyTicket ticket, int orderDetailId, LocalDateTime now) {
        OrderDetail detail = orderDetailRepository.findById(orderDetailId).orElse(null);
        if (detail == null || detail.getOrder() == null) {
            throw new AppException(ErrorCode.WARRANTY_ORDER_LINE_INVALID);
        }
        if (detail.getOrder().getStatus() != Order.Status.DELIVERED) {
            throw new AppException(ErrorCode.WARRANTY_ORDER_LINE_INVALID);
        }
        WarrantyLookupLineDTO line = lookupHelper.buildLine(detail, now);
        ticket.setOrder(detail.getOrder());
        ticket.setOrderDetail(detail);
        ticket.setProduct(detail.getProduct());
        ticket.setProductName(line.getProductName());
        ticket.setCustomerName(line.getCustomerName());
        ticket.setCustomerPhone(line.getCustomerPhone());
        ticket.setWarrantyUntil(line.getWarrantyUntil());
        ticket.setInWarranty(line.getInWarranty());
    }

    private void fillTypedInfo(WarrantyTicket ticket, WarrantyRequestDTO request) {
        InputRules.optionalText(request.getProductName(), "Tên sản phẩm", InputRules.MAX_LINE_TEXT);
        InputRules.optionalText(request.getSerialNumber(), "Số serial", 100);
        InputRules.optionalText(request.getIssueDescription(), "Mô tả lỗi", InputRules.MAX_NOTE);
        InputRules.optionalText(request.getAccessories(), "Phụ kiện kèm theo", InputRules.MAX_NOTE);
        InputRules.optionalText(request.getPhysicalCondition(), "Tình trạng ngoại quan", InputRules.MAX_NOTE);
        if (!isBlank(request.getCustomerName())) {
            InputRules.requireText(request.getCustomerName(), "Tên khách", InputRules.MIN_NAME, InputRules.MAX_NAME);
        }
        if (!isBlank(request.getProductName())) {
            ticket.setProductName(request.getProductName().trim());
        }
        if (isBlank(ticket.getProductName()) && ticket.getProduct() != null) {
            ticket.setProductName(ticket.getProduct().getProduct_name());
        }
        if (!isBlank(request.getCustomerName())) {
            ticket.setCustomerName(request.getCustomerName().trim());
        }
        if (!isBlank(request.getCustomerPhone())) {
            ticket.setCustomerPhone(PhoneUtil.normalize(request.getCustomerPhone()));
        }
        ticket.setSerialNumber(trimOrNull(request.getSerialNumber()));
        ticket.setIssueDescription(trimOrNull(request.getIssueDescription()));
        ticket.setAccessories(trimOrNull(request.getAccessories()));
        ticket.setPhysicalCondition(trimOrNull(request.getPhysicalCondition()));
    }

    private void checkRequiredInfo(WarrantyTicket ticket) {
        if (isBlank(ticket.getProductName()) || isBlank(ticket.getCustomerName())) {
            throw new AppException(ErrorCode.WARRANTY_INFO_INVALID);
        }
        if (isBlank(ticket.getCustomerPhone()) || isBlank(ticket.getIssueDescription())) {
            throw new AppException(ErrorCode.WARRANTY_INFO_INVALID);
        }
        String phone = ticket.getCustomerPhone();
        if (phone.length() != 10 || !phone.startsWith("0")) {
            throw new AppException(ErrorCode.INVALID_PHONE);
        }
    }

    private void applyWarrantyDecision(WarrantyTicket ticket, WarrantyRequestDTO request) {
        Boolean computed = ticket.getInWarranty();
        Boolean requested = request.getInWarranty();
        ticket.setWarrantyOverridden(false);
        if (computed == null) {
            ticket.setInWarranty(Boolean.TRUE.equals(requested));
            return;
        }
        if (requested == null || requested.equals(computed)) {
            return;
        }
        if (isBlank(request.getOverrideReason())) {
            throw new AppException(ErrorCode.WARRANTY_OVERRIDE_REASON_REQUIRED);
        }
        ticket.setInWarranty(requested);
        ticket.setWarrantyOverridden(true);
        ticket.setOverrideReason(InputRules.optionalText(request.getOverrideReason(), "Lý do", InputRules.MAX_NOTE));
    }

    private void checkTechnicianMove(WarrantyTicket.Status from, WarrantyTicket.Status target,
                                     WarrantyStatusRequestDTO request, String note) {
        if (!WarrantyStatusRules.technicianCanMove(from, target)) {
            throw new AppException(ErrorCode.WARRANTY_ROLE_FORBIDDEN);
        }
        if (target == WarrantyTicket.Status.DONE && "REFUNDED".equalsIgnoreCase(trimOrNull(request.getResolution()))) {
            throw new AppException(ErrorCode.WARRANTY_ROLE_FORBIDDEN);
        }
        if (target != WarrantyTicket.Status.CHECKING && note == null) {
            throw new AppException(ErrorCode.WARRANTY_NOTE_REQUIRED);
        }
    }

    private void saveHistory(WarrantyTicket ticket, WarrantyTicket.Status from, WarrantyTicket.Status to,
                             String note, Users actor, LocalDateTime now) {
        WarrantyStatusHistory history = new WarrantyStatusHistory();
        history.setTicket(ticket);
        history.setFromStatus(from);
        history.setToStatus(to);
        history.setNote(note);
        if (actor != null) {
            history.setChangedBy(actor.getUser_name());
        }
        history.setChangedAt(now);
        historyRepository.save(history);
    }

    private Map<String, Long> countByStatus() {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (WarrantyTicket.Status value : WarrantyTicket.Status.values()) {
            counts.put(value.name(), 0L);
        }
        List<Object[]> rows = ticketRepository.countByStatus();
        for (Object[] row : rows) {
            WarrantyTicket.Status status = (WarrantyTicket.Status) row[0];
            Long count = (Long) row[1];
            if (status != null) {
                counts.put(status.name(), count);
            }
        }
        return counts;
    }

    private WarrantyTicketDTO toDTO(WarrantyTicket ticket) {
        List<WarrantyStatusHistory> histories = historyRepository.findHistoryOfTicket(ticket);
        return warrantyMapper.toDTO(ticket, histories);
    }

    private WarrantyTicket findTicket(int id) {
        WarrantyTicket ticket = ticketRepository.findById(id).orElse(null);
        if (ticket == null) {
            throw new AppException(ErrorCode.WARRANTY_NOT_FOUND);
        }
        return ticket;
    }

    private Products findProductOrNull(Integer productId) {
        if (productId == null) {
            return null;
        }
        Products product = productRepository.findById(productId).orElse(null);
        if (product == null) {
            throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
        }
        return product;
    }

    private WarrantyTicket.Status parseStatus(String status) {
        for (WarrantyTicket.Status value : WarrantyTicket.Status.values()) {
            if (value.name().equalsIgnoreCase(status.trim())) {
                return value;
            }
        }
        return null;
    }

    private String generateCode(LocalDateTime now) {
        String prefix = "BH" + now.format(DateTimeFormatter.ofPattern("yyMMdd"));
        long count = ticketRepository.countByCodeStartingWith(prefix);
        return prefix + String.format("%03d", count + 1);
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private String trimOrNull(String value) {
        if (isBlank(value)) {
            return null;
        }
        return value.trim();
    }
}
