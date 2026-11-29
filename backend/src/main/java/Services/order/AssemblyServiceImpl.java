package Services.order;

import DTO.AssemblyIssueDTO;
import DTO.AssemblyJobDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.AssemblyService;
import Mapper.AssemblyMapper;
import Model.Order;
import Model.OrderDetail;
import Model.Users;
import Repository.product.OrderRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class AssemblyServiceImpl implements AssemblyService {
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private OrderLineService orderLineService;
    @Autowired
    private OrderCancelService orderCancelService;
    @Autowired
    private OrderEmailService orderEmailService;
    @Autowired
    private AssemblyMapper assemblyMapper;

    @Override
    @Transactional(readOnly = true)
    public List<AssemblyJobDTO> listJobs() {
        List<Order.Status> statuses = new ArrayList<>();
        statuses.add(Order.Status.WAITING_ASSEMBLY);
        statuses.add(Order.Status.ASSEMBLING);
        List<Order> orders = orderRepository.findAssemblyJobs(statuses, Order.Status.WAITING_STOCK);
        return assemblyMapper.toJobDTOList(orders);
    }

    @Override
    @Transactional
    public AssemblyJobDTO claim(int orderId, String actorEmail) {
        Order order = findAssemblyOrder(orderId);
        if (order.getAssignedTechnician() != null) {
            throw new AppException(ErrorCode.ASSEMBLY_ALREADY_CLAIMED);
        }
        if (order.getStatus() != Order.Status.WAITING_ASSEMBLY) {
            throw new AppException(ErrorCode.ASSEMBLY_STATE_INVALID);
        }
        Users actor = userRepository.findByEmail(actorEmail);
        order.setAssignedTechnician(actor);
        orderRepository.save(order);
        return assemblyMapper.toJobDTO(order);
    }

    @Override
    @Transactional
    public AssemblyJobDTO start(int orderId, String actorEmail) {
        Order order = findAssemblyOrder(orderId);
        checkCanWork(order, actorEmail);
        if (order.getAssignedTechnician() == null) {
            throw new AppException(ErrorCode.ASSEMBLY_STATE_INVALID);
        }
        if (order.getStatus() != Order.Status.WAITING_ASSEMBLY) {
            throw new AppException(ErrorCode.ASSEMBLY_STATE_INVALID);
        }
        if (order.getAssemblyStartedAt() == null) {
            order.setAssemblyStartedAt(LocalDateTime.now());
        }
        changeStatus(order, Order.Status.ASSEMBLING, actorEmail, "Bắt đầu lắp ráp");
        return assemblyMapper.toJobDTO(order);
    }

    @Override
    @Transactional
    public AssemblyJobDTO finish(int orderId, String note, String actorEmail) {
        Order order = findAssemblyOrder(orderId);
        checkCanWork(order, actorEmail);
        if (order.getStatus() != Order.Status.ASSEMBLING) {
            throw new AppException(ErrorCode.ASSEMBLY_STATE_INVALID);
        }
        String cleanNote = trimOrNull(note);
        if (cleanNote == null) {
            throw new AppException(ErrorCode.ASSEMBLY_NOTE_REQUIRED);
        }
        order.setAssemblyNote(cutText(cleanNote, 2000));
        order.setAssemblyFinishedAt(LocalDateTime.now());
        changeStatus(order, Order.Status.READY, actorEmail, "Lắp ráp xong");
        return assemblyMapper.toJobDTO(order);
    }

    @Override
    @Transactional
    public AssemblyJobDTO reportIssue(int orderId, AssemblyIssueDTO request, String actorEmail) {
        Order order = findAssemblyOrder(orderId);
        checkCanWork(order, actorEmail);
        if (order.getStatus() != Order.Status.ASSEMBLING && order.getStatus() != Order.Status.WAITING_ASSEMBLY) {
            throw new AppException(ErrorCode.ASSEMBLY_STATE_INVALID);
        }
        if (request == null) {
            throw new AppException(ErrorCode.ASSEMBLY_ISSUE_INVALID);
        }
        String note = trimOrNull(request.getNote());
        if (note == null) {
            throw new AppException(ErrorCode.ASSEMBLY_NOTE_REQUIRED);
        }
        OrderDetail faultyLine = findLineOfOrder(order, request.getOrderDetailId());
        if (faultyLine == null || faultyLine.getFulfillment() == OrderDetail.Fulfillment.TO_ORDER) {
            throw new AppException(ErrorCode.ASSEMBLY_ISSUE_INVALID);
        }
        Integer quantity = request.getQuantity();
        if (quantity == null || quantity < 1 || quantity > faultyLine.getQuantity()) {
            throw new AppException(ErrorCode.ASSEMBLY_ISSUE_INVALID);
        }

        OrderDetail replacement = orderLineService.copyLine(order, faultyLine, quantity, BigDecimal.ZERO,
                OrderDetail.Fulfillment.TO_ORDER);
        order.getOrderDetails().add(replacement);
        String procurementNote = cutText("Thay linh kiện lỗi: " + note, 1000);
        orderLineService.createProcurement(order, replacement, procurementNote);

        String historyNote = "Thợ báo lỗi linh kiện " + faultyLine.getName() + " x" + quantity + ": " + note;
        changeStatus(order, Order.Status.WAITING_STOCK, actorEmail, cutText(historyNote, 255));
        return assemblyMapper.toJobDTO(order);
    }

    private Order findAssemblyOrder(int orderId) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            throw new AppException(ErrorCode.ORDER_NOT_FOUND);
        }
        if (!order.isNeedsAssembly()) {
            throw new AppException(ErrorCode.ASSEMBLY_STATE_INVALID);
        }
        return order;
    }

    private void checkCanWork(Order order, String actorEmail) {
        Users actor = userRepository.findByEmail(actorEmail);
        if (actor != null && actor.getRole() == Users.Role.ADMIN) {
            return;
        }
        Users technician = order.getAssignedTechnician();
        if (technician == null || actorEmail == null || !actorEmail.equals(technician.getEmail())) {
            throw new AppException(ErrorCode.ASSEMBLY_NOT_ASSIGNED);
        }
    }

    private OrderDetail findLineOfOrder(Order order, Integer orderDetailId) {
        if (orderDetailId == null || order.getOrderDetails() == null) {
            return null;
        }
        for (OrderDetail line : order.getOrderDetails()) {
            if (line.getOrderDetail_id() == orderDetailId) {
                return line;
            }
        }
        return null;
    }

    private void changeStatus(Order order, Order.Status newStatus, String actorEmail, String note) {
        Order.Status oldStatus = order.getStatus();
        order.setStatus(newStatus);
        orderRepository.save(order);
        orderCancelService.writeHistory(order, oldStatus, newStatus, actorEmail, note);
        orderEmailService.sendStatusChanged(order, null);
    }

    private String cutText(String text, int maxLength) {
        if (text.length() > maxLength) {
            return text.substring(0, maxLength);
        }
        return text;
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
