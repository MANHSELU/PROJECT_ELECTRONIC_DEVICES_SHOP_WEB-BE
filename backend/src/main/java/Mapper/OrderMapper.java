package Mapper;

import DTO.OrderDTO;
import DTO.OrderDetailDTO;
import DTO.OrderHistoryDTO;
import DTO.OrderPageDTO;
import DTO.OrderSummaryDTO;
import Model.Order;
import Model.OrderDetail;
import Model.OrderStatusHistory;
import Util.OrderEmailTemplate;
import Util.ProductImageUtil;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Component
public class OrderMapper {

    public OrderDTO toOrderDTO(Order order, List<OrderStatusHistory> historyList) {
        OrderDTO dto = new OrderDTO();
        dto.setOrderId(order.getOrder_id());
        dto.setOrderCode(order.getOrderCode());
        dto.setStatus(order.getStatus());
        dto.setPaymentMethod(order.getPaymentMethod());
        dto.setPaymentStatus(order.getPaymentStatus());
        dto.setReceiverName(order.getReceiverName());
        dto.setReceiverPhone(order.getReceiverPhone());
        dto.setShippingAddress(order.getShippingAddress());
        dto.setShippingFee(order.getShippingFee());
        dto.setTotalPrice(order.getTotal_price());
        dto.setVoucherCode(order.getVoucherCode());
        // Đơn cũ chưa có cột giảm giá thì coi như 0
        if (order.getDiscountAmount() == null) {
            dto.setDiscountAmount(BigDecimal.ZERO);
        } else {
            dto.setDiscountAmount(order.getDiscountAmount());
        }
        dto.setTrackingCode(order.getTrackingCode());
        dto.setShippingUnit(order.getShippingUnit());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setItems(toDetailDTOList(order.getOrderDetails()));
        dto.setHistory(toHistoryDTOList(historyList));
        dto.setSource(order.getSource());
        dto.setCustomerName(order.getCustomerName());
        dto.setCustomerPhone(order.getCustomerPhone());
        BigDecimal deposit = order.getDepositAmount();
        if (deposit == null) {
            deposit = BigDecimal.ZERO;
        }
        dto.setDepositAmount(deposit);
        BigDecimal paidAmount = calculatePaidAmount(order, deposit);
        dto.setPaidAmount(paidAmount);
        dto.setRemaining(calculateRemaining(order, paidAmount));
        dto.setRefundDue(calculateRefundDue(order));
        dto.setNeedsAssembly(order.isNeedsAssembly());
        dto.setPickupAtStore(order.isPickupAtStore());
        dto.setNote(order.getNote());
        if (order.getQuote() != null) {
            dto.setQuoteId(order.getQuote().getId());
            dto.setQuoteCode(order.getQuote().getQuoteCode());
        }
        if (order.getCreatedBy() != null) {
            dto.setCreatedByName(order.getCreatedBy().getUser_name());
        }
        if (order.getAssignedTechnician() != null) {
            dto.setAssignedTechnicianId(order.getAssignedTechnician().getUser_id());
            dto.setAssignedTechnicianName(order.getAssignedTechnician().getUser_name());
        }
        dto.setAssemblyNote(order.getAssemblyNote());
        dto.setAssemblyStartedAt(order.getAssemblyStartedAt());
        dto.setAssemblyFinishedAt(order.getAssemblyFinishedAt());
        return dto;
    }

    private BigDecimal calculatePaidAmount(Order order, BigDecimal deposit) {
        BigDecimal paid = order.getPaidAmount();
        if (paid == null) {
            paid = deposit;
        }
        BigDecimal total = order.getTotal_price();
        if (total == null) {
            return paid;
        }
        boolean noPaidAmount = order.getPaidAmount() == null || order.getPaidAmount().signum() == 0;
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID && noPaidAmount) {
            return total;
        }
        return paid;
    }

    private BigDecimal calculateRefundDue(Order order) {
        if (order.getStatus() != Order.Status.CANCELLED || order.getPaymentStatus() == Order.PaymentStatus.REFUNDED) {
            return BigDecimal.ZERO;
        }
        BigDecimal deposit = order.getDepositAmount();
        if (deposit == null) {
            deposit = BigDecimal.ZERO;
        }
        return calculatePaidAmount(order, deposit);
    }

    private BigDecimal calculateRemaining(Order order, BigDecimal paidAmount) {
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            return BigDecimal.ZERO;
        }
        BigDecimal total = order.getTotal_price();
        if (total == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal remaining = total.subtract(paidAmount);
        if (remaining.compareTo(BigDecimal.ZERO) < 0) {
            return BigDecimal.ZERO;
        }
        return remaining;
    }

    public OrderSummaryDTO toSummaryDTO(Order order) {
        OrderSummaryDTO dto = new OrderSummaryDTO();
        dto.setRefundDue(calculateRefundDue(order));
        dto.setOrderId(order.getOrder_id());
        dto.setOrderCode(order.getOrderCode());
        dto.setStatus(order.getStatus());
        dto.setPaymentMethod(order.getPaymentMethod());
        dto.setPaymentStatus(order.getPaymentStatus());
        dto.setReceiverName(order.getReceiverName());
        dto.setReceiverPhone(order.getReceiverPhone());
        dto.setTotalPrice(order.getTotal_price());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setSource(order.getSource());
        dto.setCustomerName(order.getCustomerName());
        dto.setCustomerPhone(order.getCustomerPhone());
        dto.setNeedsAssembly(order.isNeedsAssembly());
        return dto;
    }

    public OrderPageDTO toPageDTO(Page<Order> orderPage) {
        List<OrderSummaryDTO> items = new ArrayList<>();
        for (Order order : orderPage.getContent()) {
            items.add(toSummaryDTO(order));
        }
        OrderPageDTO dto = new OrderPageDTO();
        dto.setItems(items);
        dto.setPage(orderPage.getNumber());
        dto.setSize(orderPage.getSize());
        dto.setTotalElements(orderPage.getTotalElements());
        dto.setTotalPages(orderPage.getTotalPages());
        return dto;
    }

    private List<OrderDetailDTO> toDetailDTOList(List<OrderDetail> details) {
        List<OrderDetailDTO> result = new ArrayList<>();
        if (details == null) {
            return result;
        }
        for (OrderDetail detail : details) {
            OrderDetailDTO dto = new OrderDetailDTO();
            dto.setOrderDetailId(detail.getOrderDetail_id());
            if (detail.getProduct() != null) {
                dto.setProductId(detail.getProduct().getProduct_id());
            }
            String name = OrderEmailTemplate.lineName(detail);
            dto.setProductName(name);
            dto.setName(name);
            dto.setSpec(detail.getSpec());
            dto.setImageUrl(ProductImageUtil.getFirstImageUrl(detail.getProduct()));
            dto.setLineType(detail.getLineType());
            dto.setFulfillment(detail.getFulfillment());
            dto.setQuantity(detail.getQuantity());
            dto.setPrice(detail.getPrice());
            dto.setLineTotal(detail.getPrice().multiply(BigDecimal.valueOf(detail.getQuantity())));
            result.add(dto);
        }
        return result;
    }

    private List<OrderHistoryDTO> toHistoryDTOList(List<OrderStatusHistory> historyList) {
        List<OrderHistoryDTO> result = new ArrayList<>();
        if (historyList == null) {
            return result;
        }
        for (OrderStatusHistory history : historyList) {
            OrderHistoryDTO dto = new OrderHistoryDTO();
            dto.setFromStatus(history.getFromStatus());
            dto.setToStatus(history.getToStatus());
            dto.setChangedBy(history.getChangedBy());
            dto.setNote(history.getNote());
            dto.setChangedAt(history.getChangedAt());
            result.add(dto);
        }
        return result;
    }
}
