package Mapper;

import DTO.CashShiftDTO;
import DTO.CashShiftPageDTO;
import DTO.PaymentReceiptDTO;
import Model.CashShift;
import Model.Order;
import Model.PaymentReceipt;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Component
public class CashReceiptMapper {

    public PaymentReceiptDTO toReceiptDTO(PaymentReceipt receipt) {
        PaymentReceiptDTO dto = new PaymentReceiptDTO();
        dto.setId(receipt.getId());
        dto.setCode(receipt.getCode());
        Order order = receipt.getOrder();
        if (order != null) {
            dto.setOrderId(order.getOrder_id());
            dto.setOrderCode(order.getOrderCode());
            dto.setCustomerName(pickCustomerName(order));
            dto.setCustomerPhone(pickCustomerPhone(order));
        }
        dto.setType(receipt.getType());
        dto.setMethod(receipt.getMethod());
        dto.setAmount(receipt.getAmount());
        dto.setNote(receipt.getNote());
        if (receipt.getShift() != null) {
            dto.setShiftId(receipt.getShift().getId());
        }
        if (receipt.getCreatedBy() != null) {
            dto.setCreatedById(receipt.getCreatedBy().getUser_id());
            dto.setCreatedByName(receipt.getCreatedBy().getUser_name());
        }
        dto.setCreatedAt(receipt.getCreatedAt());
        dto.setCancelled(receipt.isCancelledReceipt());
        dto.setCancelReason(receipt.getCancelReason());
        dto.setCancelledAt(receipt.getCancelledAt());
        if (receipt.getCancelledBy() != null) {
            dto.setCancelledByName(receipt.getCancelledBy().getUser_name());
        }
        return dto;
    }

    public List<PaymentReceiptDTO> toReceiptDTOList(List<PaymentReceipt> receipts) {
        List<PaymentReceiptDTO> result = new ArrayList<>();
        for (PaymentReceipt receipt : receipts) {
            result.add(toReceiptDTO(receipt));
        }
        return result;
    }

    public CashShiftDTO toShiftDTO(CashShift shift, List<PaymentReceipt> receipts) {
        CashShiftDTO dto = new CashShiftDTO();
        dto.setId(shift.getId());
        if (shift.getStaff() != null) {
            dto.setStaffId(shift.getStaff().getUser_id());
            dto.setStaffName(shift.getStaff().getUser_name());
        }
        dto.setOpenedAt(shift.getOpenedAt());
        dto.setOpeningCash(zeroIfNull(shift.getOpeningCash()));
        dto.setClosedAt(shift.getClosedAt());
        dto.setCountedCash(shift.getCountedCash());
        dto.setExpectedCash(zeroIfNull(shift.getExpectedCash()));
        dto.setDifference(shift.getDifference());
        dto.setCashTotal(zeroIfNull(shift.getCashTotal()));
        dto.setBankTotal(zeroIfNull(shift.getBankTotal()));
        dto.setRefundTotal(zeroIfNull(shift.getRefundTotal()));
        BigDecimal cashRefund = dto.getOpeningCash().add(dto.getCashTotal()).subtract(dto.getExpectedCash());
        dto.setCashRefundTotal(cashRefund);
        if (shift.getReceiptCount() == null) {
            dto.setReceiptCount(0);
        } else {
            dto.setReceiptCount(shift.getReceiptCount());
        }
        dto.setNote(shift.getNote());
        dto.setStatus(shift.getStatus());
        if (receipts != null) {
            dto.setReceipts(toReceiptDTOList(receipts));
        }
        return dto;
    }

    public CashShiftPageDTO toShiftPageDTO(Page<CashShift> shiftPage, List<CashShiftDTO> items) {
        CashShiftPageDTO dto = new CashShiftPageDTO();
        dto.setItems(items);
        dto.setPage(shiftPage.getNumber());
        dto.setSize(shiftPage.getSize());
        dto.setTotalElements(shiftPage.getTotalElements());
        dto.setTotalPages(shiftPage.getTotalPages());
        return dto;
    }

    private String pickCustomerName(Order order) {
        if (order.getCustomerName() != null) {
            return order.getCustomerName();
        }
        return order.getReceiverName();
    }

    private String pickCustomerPhone(Order order) {
        if (order.getCustomerPhone() != null) {
            return order.getCustomerPhone();
        }
        return order.getReceiverPhone();
    }

    private BigDecimal zeroIfNull(BigDecimal value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        return value;
    }
}
