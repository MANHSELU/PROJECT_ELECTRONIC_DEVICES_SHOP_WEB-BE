package Services.order;

import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.StockLedgerService;
import Model.Order;
import Model.OrderDetail;
import Model.OrderStatusHistory;
import Model.ProcurementItem;
import Model.StockMovement;
import Repository.product.OrderRepository;
import Repository.product.OrderStatusHistoryRepository;
import Repository.product.ProcurementItemRepository;
import Repository.product.VoucherRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

// Dùng chung cho: member hủy đơn, admin hủy đơn, job tự hủy đơn hết hạn
@Service
public class OrderCancelService {
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private OrderStatusHistoryRepository historyRepository;
    @Autowired
    private StockLedgerService stockLedgerService;
    @Autowired
    private OrderEmailService orderEmailService;
    @Autowired
    private VoucherRepository voucherRepository;
    @Autowired
    private ProcurementItemRepository procurementItemRepository;
    @Autowired
    private UserRepository userRepository;

    @Transactional
    public void cancelOrder(int orderId, String changedBy, String note) {
        // Nạp lại đơn trong transaction này để đọc được các dòng chi tiết
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
        if (order.getStatus() == Order.Status.CANCELLED) {
            return;
        }
        restoreStock(order, changedBy);
        cancelOpenProcurements(order, changedBy);
        // Trả lại lượt dùng mã giảm giá (nếu đơn có dùng mã)
        if (order.getVoucherCode() != null) {
            voucherRepository.decreaseUsedCount(order.getVoucherCode());
        }
        Order.Status oldStatus = order.getStatus();
        order.setStatus(Order.Status.CANCELLED);
        orderRepository.save(order);
        // Ghi lịch sử đổi trạng thái
        writeHistory(order, oldStatus, Order.Status.CANCELLED, changedBy, note);
        // Gửi email báo đơn đã hủy (kèm lý do nếu có)
        orderEmailService.sendStatusChanged(order, note);
    }

    public void writeHistory(Order order, Order.Status from, Order.Status to, String changedBy, String note) {
        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setFromStatus(from);
        history.setToStatus(to);
        history.setChangedBy(changedBy);
        history.setNote(note);
        history.setChangedAt(LocalDateTime.now());
        historyRepository.save(history);
    }

    private void restoreStock(Order order, String changedBy) {
        for (OrderDetail detail : order.getOrderDetails()) {
            if (detail.getProduct() == null) {
                continue;
            }
            if (detail.getLineType() == OrderDetail.LineType.CUSTOM) {
                continue;
            }
            if (detail.getFulfillment() == OrderDetail.Fulfillment.TO_ORDER) {
                continue;
            }
            stockLedgerService.increase(detail.getProduct(), detail.getQuantity(), StockMovement.Type.ORDER_CANCEL_RETURN,
                    "ORDER", order.getOrder_id(), changedBy, "Hủy đơn " + order.getOrderCode());
        }
    }

    private void cancelOpenProcurements(Order order, String changedBy) {
        List<ProcurementItem> items = procurementItemRepository.findItemsOfOrder(order.getOrder_id());
        LocalDateTime now = LocalDateTime.now();
        for (ProcurementItem item : items) {
            if (!item.isOpen()) {
                continue;
            }
            item.setStatus(ProcurementItem.Status.CANCELLED);
            item.setUpdatedAt(now);
            if (changedBy != null) {
                item.setUpdatedBy(userRepository.findByEmail(changedBy));
            }
            procurementItemRepository.save(item);
        }
    }
}
