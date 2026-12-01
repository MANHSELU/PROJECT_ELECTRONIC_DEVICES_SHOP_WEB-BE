package Mapper;

import DTO.CustomerFollowUpDTO;
import DTO.CustomerNoteDTO;
import DTO.CustomerOrderItemDTO;
import DTO.CustomerProfileSummaryDTO;
import DTO.CustomerQuoteItemDTO;
import DTO.CustomerStatsDTO;
import Model.CustomerNote;
import Model.Order;
import Model.Quote;
import Services.customer.CustomerGroup;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

@Component
public class CustomerProfileMapper {
    public static final String FOLLOW_UP_NOTE = "NOTE";
    public static final String FOLLOW_UP_QUOTE = "QUOTE";

    @Autowired
    private QuoteMapper quoteMapper;

    public CustomerProfileSummaryDTO toSummary(CustomerGroup group) {
        CustomerProfileSummaryDTO dto = new CustomerProfileSummaryDTO();
        dto.setKey(group.getKey());
        dto.setName(group.getName());
        dto.setPhone(group.getPhone());
        dto.setEmail(group.getEmail());
        if (group.getUser() != null) {
            dto.setHasAccount(true);
            dto.setUserId(group.getUser().getUser_id());
        }
        dto.setOrderCount(countActiveOrders(group));
        dto.setTotalSpent(sumSpent(group));
        dto.setLastOrderAt(findLastOrderAt(group));
        dto.setOpenQuoteCount(countOpenQuotes(group));
        return dto;
    }

    public CustomerStatsDTO toStats(CustomerGroup group) {
        CustomerStatsDTO dto = new CustomerStatsDTO();
        BigDecimal totalSpent = sumSpent(group);
        long revenueOrders = 0;
        long cancelledCount = 0;
        for (Order order : group.getOrders()) {
            if (isRevenueOrder(order)) {
                revenueOrders++;
            }
            if (order.getStatus() == Order.Status.CANCELLED) {
                cancelledCount++;
            }
        }
        dto.setOrderCount(countActiveOrders(group));
        dto.setTotalSpent(totalSpent);
        dto.setAverageOrderValue(BigDecimal.ZERO);
        if (revenueOrders > 0) {
            dto.setAverageOrderValue(totalSpent.divide(BigDecimal.valueOf(revenueOrders), 0, RoundingMode.HALF_UP));
        }
        dto.setFirstOrderAt(findFirstOrderAt(group));
        dto.setLastOrderAt(findLastOrderAt(group));
        dto.setCancelledCount(cancelledCount);
        return dto;
    }

    public CustomerOrderItemDTO toOrderItem(Order order) {
        CustomerOrderItemDTO dto = new CustomerOrderItemDTO();
        dto.setId(order.getOrder_id());
        dto.setCode(order.getOrderCode());
        dto.setCreatedAt(getOrderTime(order));
        if (order.getStatus() != null) {
            dto.setStatus(order.getStatus().name());
        }
        dto.setSource(Order.Source.WEB.name());
        if (order.getSource() != null) {
            dto.setSource(order.getSource().name());
        }
        dto.setTotal(getOrderTotal(order));
        dto.setRemaining(calculateRemaining(order));
        return dto;
    }

    public CustomerQuoteItemDTO toQuoteItem(Quote quote) {
        CustomerQuoteItemDTO dto = new CustomerQuoteItemDTO();
        dto.setId(quote.getId());
        dto.setCode(quote.getQuoteCode());
        dto.setCreatedAt(quote.getCreatedAt());
        dto.setStatus(quoteMapper.getShownStatus(quote).name());
        dto.setTotal(quote.getSubtotal());
        dto.setValidUntil(quote.getValidUntil());
        return dto;
    }

    public CustomerNoteDTO toNoteDTO(CustomerNote note) {
        CustomerNoteDTO dto = new CustomerNoteDTO();
        dto.setId(note.getId());
        dto.setCustomerKey(note.getCustomerKey());
        dto.setContent(note.getContent());
        dto.setFollowUpDate(note.getFollowUpDate());
        dto.setDone(note.isDone());
        dto.setCreatedAt(note.getCreatedAt());
        if (note.getCreatedBy() != null) {
            dto.setCreatedById(note.getCreatedBy().getUser_id());
            dto.setCreatedByName(note.getCreatedBy().getUser_name());
            dto.setCreatedByEmail(note.getCreatedBy().getEmail());
        }
        return dto;
    }

    public CustomerFollowUpDTO toNoteFollowUp(CustomerNote note, CustomerGroup group) {
        CustomerFollowUpDTO dto = new CustomerFollowUpDTO();
        dto.setType(FOLLOW_UP_NOTE);
        dto.setCustomerKey(note.getCustomerKey());
        if (group != null) {
            dto.setCustomerName(group.getName());
            dto.setPhone(group.getPhone());
        }
        dto.setTitle(note.getContent());
        dto.setDueDate(note.getFollowUpDate());
        dto.setLink("/admin/customers/" + note.getCustomerKey());
        return dto;
    }

    public CustomerFollowUpDTO toQuoteFollowUp(Quote quote, String customerKey) {
        CustomerFollowUpDTO dto = new CustomerFollowUpDTO();
        dto.setType(FOLLOW_UP_QUOTE);
        dto.setCustomerKey(customerKey);
        dto.setCustomerName(quote.getCustomerName());
        dto.setPhone(quote.getCustomerPhone());
        dto.setTitle("Báo giá " + quote.getQuoteCode() + " sắp hết hạn");
        dto.setDueDate(quote.getValidUntil().toLocalDate());
        dto.setLink("/admin/quotes/" + quote.getId());
        return dto;
    }

    public boolean isRevenueOrder(Order order) {
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            return true;
        }
        boolean payOnDelivery = order.getPaymentMethod() == Order.PaymentMethod.COD
                || order.getPaymentMethod() == Order.PaymentMethod.CASH;
        return payOnDelivery && order.getStatus() == Order.Status.DELIVERED;
    }

    public LocalDateTime getOrderTime(Order order) {
        if (order.getCreatedAt() != null) {
            return order.getCreatedAt();
        }
        return order.getOrder_Date();
    }

    private BigDecimal getOrderTotal(Order order) {
        if (order.getTotal_price() == null) {
            return BigDecimal.ZERO;
        }
        return order.getTotal_price();
    }

    private BigDecimal calculateRemaining(Order order) {
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            return BigDecimal.ZERO;
        }
        BigDecimal deposit = order.getDepositAmount();
        if (deposit == null) {
            deposit = BigDecimal.ZERO;
        }
        BigDecimal remaining = getOrderTotal(order).subtract(deposit);
        if (remaining.compareTo(BigDecimal.ZERO) < 0) {
            return BigDecimal.ZERO;
        }
        return remaining;
    }

    private long countActiveOrders(CustomerGroup group) {
        long count = 0;
        for (Order order : group.getOrders()) {
            if (order.getStatus() != Order.Status.CANCELLED) {
                count++;
            }
        }
        return count;
    }

    private BigDecimal sumSpent(CustomerGroup group) {
        BigDecimal total = BigDecimal.ZERO;
        for (Order order : group.getOrders()) {
            if (isRevenueOrder(order)) {
                total = total.add(getOrderTotal(order));
            }
        }
        return total;
    }

    private LocalDateTime findLastOrderAt(CustomerGroup group) {
        LocalDateTime last = null;
        for (Order order : group.getOrders()) {
            LocalDateTime time = getOrderTime(order);
            if (time != null && (last == null || time.isAfter(last))) {
                last = time;
            }
        }
        return last;
    }

    private LocalDateTime findFirstOrderAt(CustomerGroup group) {
        LocalDateTime first = null;
        for (Order order : group.getOrders()) {
            LocalDateTime time = getOrderTime(order);
            if (time != null && (first == null || time.isBefore(first))) {
                first = time;
            }
        }
        return first;
    }

    private long countOpenQuotes(CustomerGroup group) {
        long count = 0;
        for (Quote quote : group.getQuotes()) {
            Quote.Status status = quoteMapper.getShownStatus(quote);
            if (status == Quote.Status.DRAFT || status == Quote.Status.SENT) {
                count++;
            }
        }
        return count;
    }
}
