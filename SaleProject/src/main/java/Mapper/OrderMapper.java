package Mapper;

import DTO.OrderDTO;
import DTO.OrderDetailDTO;
import DTO.OrderHistoryDTO;
import DTO.OrderPageDTO;
import DTO.OrderSummaryDTO;
import Model.Order;
import Model.OrderDetail;
import Model.OrderStatusHistory;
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
        return dto;
    }

    public OrderSummaryDTO toSummaryDTO(Order order) {
        OrderSummaryDTO dto = new OrderSummaryDTO();
        dto.setOrderId(order.getOrder_id());
        dto.setOrderCode(order.getOrderCode());
        dto.setStatus(order.getStatus());
        dto.setPaymentMethod(order.getPaymentMethod());
        dto.setPaymentStatus(order.getPaymentStatus());
        dto.setReceiverName(order.getReceiverName());
        dto.setReceiverPhone(order.getReceiverPhone());
        dto.setTotalPrice(order.getTotal_price());
        dto.setCreatedAt(order.getCreatedAt());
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
            dto.setProductId(detail.getProduct().getProduct_id());
            dto.setProductName(detail.getProduct().getProduct_name());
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
