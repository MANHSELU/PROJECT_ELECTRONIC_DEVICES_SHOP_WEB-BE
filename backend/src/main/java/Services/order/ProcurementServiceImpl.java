package Services.order;

import Util.InputRules;
import DTO.ProcurementDTO;
import DTO.ProcurementPageDTO;
import DTO.ProcurementUpdateDTO;
import DTO.ReceiptLineInput;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.ProcurementService;
import Interface.StockLedgerService;
import Interface.StockReceiptService;
import Mapper.ProcurementMapper;
import Model.Order;
import Model.OrderDetail;
import Model.ProcurementItem;
import Model.StockMovement;
import Model.StockReceipt;
import Model.Supplier;
import Model.Users;
import Repository.product.OrderDetailRepository;
import Repository.product.OrderRepository;
import Repository.product.ProcurementItemRepository;
import Repository.product.StockReceiptRepository;
import Repository.product.SupplierRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class ProcurementServiceImpl implements ProcurementService {
    @Autowired
    private ProcurementItemRepository procurementItemRepository;
    @Autowired
    private SupplierRepository supplierRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private OrderDetailRepository orderDetailRepository;
    @Autowired
    private StockReceiptRepository stockReceiptRepository;
    @Autowired
    private StockReceiptService stockReceiptService;
    @Autowired
    private StockLedgerService stockLedgerService;
    @Autowired
    private OrderCancelService orderCancelService;
    @Autowired
    private OrderEmailService orderEmailService;
    @Autowired
    private ProcurementMapper procurementMapper;

    @Override
    @Transactional(readOnly = true)
    public ProcurementPageDTO listProcurements(String status, Integer supplierId, Integer orderId, int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new AppException(ErrorCode.PROCUREMENT_PAGING_INVALID);
        }
        List<ProcurementItem.Status> statuses = new ArrayList<>();
        if (status == null || status.trim().isEmpty()) {
            statuses.add(ProcurementItem.Status.NEED_ORDER);
            statuses.add(ProcurementItem.Status.ASKED);
            statuses.add(ProcurementItem.Status.ORDERED);
        } else {
            statuses.add(parseStatus(status, ErrorCode.PROCUREMENT_FILTER_INVALID));
        }
        Page<ProcurementItem> result = procurementItemRepository.search(statuses, supplierId, orderId,
                PageRequest.of(page, size));
        return procurementMapper.toPageDTO(result);
    }

    @Override
    @Transactional
    public ProcurementDTO updateProcurement(int id, ProcurementUpdateDTO request, String actorEmail) {
        ProcurementItem item = findItem(id);
        if (!item.isOpen()) {
            throw new AppException(ErrorCode.PROCUREMENT_CLOSED);
        }
        if (request == null) {
            return procurementMapper.toDTO(item);
        }
        if (request.getStatus() != null) {
            ProcurementItem.Status newStatus = parseStatus(request.getStatus(), ErrorCode.PROCUREMENT_STATUS_INVALID);
            if (newStatus == ProcurementItem.Status.ARRIVED || newStatus == ProcurementItem.Status.CANCELLED) {
                throw new AppException(ErrorCode.PROCUREMENT_STATUS_INVALID);
            }
            item.setStatus(newStatus);
        }
        if (request.getPurchasePrice() != null) {
            if (request.getPurchasePrice().compareTo(BigDecimal.ZERO) < 0) {
                throw new AppException(ErrorCode.PROCUREMENT_PRICE_INVALID);
            }
            InputRules.requireMoney(request.getPurchasePrice(), "Giá nhập");
            item.setPurchasePrice(request.getPurchasePrice());
        }
        if (request.getSupplierId() != null) {
            Supplier supplier = supplierRepository.findById(request.getSupplierId()).orElse(null);
            if (supplier == null) {
                throw new AppException(ErrorCode.SUPPLIER_NOT_FOUND);
            }
            item.setSupplier(supplier);
        }
        if (request.getExpectedDate() != null) {
            item.setExpectedDate(request.getExpectedDate());
        }
        if (request.getNote() != null) {
            item.setNote(InputRules.optionalText(request.getNote(), "Ghi chú", InputRules.MAX_NOTE));
        }
        item.setUpdatedBy(findActor(actorEmail));
        item.setUpdatedAt(LocalDateTime.now());
        procurementItemRepository.save(item);
        return procurementMapper.toDTO(item);
    }

    @Override
    @Transactional
    public ProcurementDTO arrive(int id, String actorEmail) {
        ProcurementItem item = findItem(id);
        if (!item.isOpen()) {
            throw new AppException(ErrorCode.PROCUREMENT_CLOSED);
        }
        Order order = item.getOrder();
        if (order == null || order.getStatus() == Order.Status.CANCELLED) {
            throw new AppException(ErrorCode.PROCUREMENT_CLOSED);
        }

        List<ReceiptLineInput> receiptLines = new ArrayList<>();
        receiptLines.add(new ReceiptLineInput(item.getProduct(), item.getName(), item.getQuantity(),
                item.getPurchasePrice()));
        StockReceipt receipt = stockReceiptService.createCompletedForOrderArrival(order, receiptLines, actorEmail);
        if (item.getSupplier() != null) {
            receipt.setSupplier(item.getSupplier());
            stockReceiptRepository.save(receipt);
        }

        if (item.getProduct() != null) {
            boolean taken = stockLedgerService.decrease(item.getProduct(), item.getQuantity(),
                    StockMovement.Type.SALE, "ORDER", order.getOrder_id(), actorEmail,
                    "Giữ hàng về cho đơn " + order.getOrderCode());
            if (!taken) {
                throw new AppException(ErrorCode.OUT_OF_STOCK);
            }
        }

        OrderDetail detail = item.getOrderDetail();
        if (detail != null) {
            detail.setFulfillment(OrderDetail.Fulfillment.ARRIVED);
            orderDetailRepository.save(detail);
        }
        item.setStatus(ProcurementItem.Status.ARRIVED);
        item.setStockReceipt(receipt);
        item.setUpdatedBy(findActor(actorEmail));
        item.setUpdatedAt(LocalDateTime.now());
        procurementItemRepository.save(item);

        moveOrderForwardIfComplete(order, actorEmail);
        return procurementMapper.toDTO(item);
    }

    private void moveOrderForwardIfComplete(Order order, String actorEmail) {
        if (order.getStatus() != Order.Status.WAITING_STOCK) {
            return;
        }
        if (order.getOrderDetails() != null) {
            for (OrderDetail line : order.getOrderDetails()) {
                if (line.getFulfillment() == OrderDetail.Fulfillment.TO_ORDER) {
                    return;
                }
            }
        }
        Order.Status newStatus = Order.Status.READY;
        if (order.isNeedsAssembly()) {
            newStatus = Order.Status.WAITING_ASSEMBLY;
        }
        Order.Status oldStatus = order.getStatus();
        order.setStatus(newStatus);
        orderRepository.save(order);
        orderCancelService.writeHistory(order, oldStatus, newStatus, actorEmail, "Hàng về đủ");
        orderEmailService.sendStatusChanged(order, null);
    }

    private ProcurementItem.Status parseStatus(String status, ErrorCode errorCode) {
        String value = status.trim().toUpperCase();
        for (ProcurementItem.Status candidate : ProcurementItem.Status.values()) {
            if (candidate.name().equals(value)) {
                return candidate;
            }
        }
        throw new AppException(errorCode);
    }

    private ProcurementItem findItem(int id) {
        ProcurementItem item = procurementItemRepository.findById(id).orElse(null);
        if (item == null) {
            throw new AppException(ErrorCode.PROCUREMENT_NOT_FOUND);
        }
        return item;
    }

    private Users findActor(String actorEmail) {
        if (actorEmail == null) {
            return null;
        }
        return userRepository.findByEmail(actorEmail);
    }
}
