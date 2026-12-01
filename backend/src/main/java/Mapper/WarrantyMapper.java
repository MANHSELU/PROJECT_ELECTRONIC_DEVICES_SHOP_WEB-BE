package Mapper;

import DTO.CustomerWarrantyDTO;
import DTO.CustomerWarrantyStepDTO;
import DTO.WarrantyHistoryDTO;
import DTO.WarrantyPageDTO;
import DTO.WarrantySummaryDTO;
import DTO.WarrantyTicketDTO;
import Model.WarrantyStatusHistory;
import Model.WarrantyTicket;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
public class WarrantyMapper {
    public WarrantyTicketDTO toDTO(WarrantyTicket ticket, List<WarrantyStatusHistory> histories) {
        WarrantyTicketDTO dto = new WarrantyTicketDTO();
        dto.setId(ticket.getId());
        dto.setCode(ticket.getCode());
        if (ticket.getOrder() != null) {
            dto.setOrderId(ticket.getOrder().getOrder_id());
            dto.setOrderCode(ticket.getOrder().getOrderCode());
        }
        if (ticket.getOrderDetail() != null) {
            dto.setOrderDetailId(ticket.getOrderDetail().getOrderDetail_id());
        }
        if (ticket.getProduct() != null) {
            dto.setProductId(ticket.getProduct().getProduct_id());
        }
        dto.setProductName(ticket.getProductName());
        dto.setSerialNumber(ticket.getSerialNumber());
        dto.setCustomerName(ticket.getCustomerName());
        dto.setCustomerPhone(ticket.getCustomerPhone());
        dto.setIssueDescription(ticket.getIssueDescription());
        dto.setAccessories(ticket.getAccessories());
        dto.setPhysicalCondition(ticket.getPhysicalCondition());
        dto.setInWarranty(ticket.getInWarranty());
        dto.setWarrantyUntil(ticket.getWarrantyUntil());
        dto.setWarrantyOverridden(ticket.getWarrantyOverridden());
        dto.setOverrideReason(ticket.getOverrideReason());
        dto.setStatus(ticket.getStatus().name());
        dto.setResolution(getResolutionName(ticket));
        dto.setResolutionNote(ticket.getResolutionNote());
        dto.setRefundAmount(ticket.getRefundAmount());
        dto.setRejectReason(ticket.getRejectReason());
        if (ticket.getSupplier() != null) {
            dto.setSupplierId(ticket.getSupplier().getId());
            dto.setSupplierName(ticket.getSupplier().getName());
        }
        dto.setExpectedReturnDate(ticket.getExpectedReturnDate());
        dto.setOverdue(isOverdue(ticket));
        if (ticket.getCreatedBy() != null) {
            dto.setCreatedBy(ticket.getCreatedBy().getUser_name());
        }
        dto.setReceivedAt(ticket.getReceivedAt());
        dto.setReturnedAt(ticket.getReturnedAt());
        dto.setUpdatedAt(ticket.getUpdatedAt());
        dto.setHistory(toHistoryList(histories));
        return dto;
    }

    public WarrantySummaryDTO toSummaryDTO(WarrantyTicket ticket) {
        WarrantySummaryDTO dto = new WarrantySummaryDTO();
        dto.setId(ticket.getId());
        dto.setCode(ticket.getCode());
        dto.setProductName(ticket.getProductName());
        dto.setSerialNumber(ticket.getSerialNumber());
        dto.setCustomerName(ticket.getCustomerName());
        dto.setCustomerPhone(ticket.getCustomerPhone());
        dto.setStatus(ticket.getStatus().name());
        dto.setInWarranty(ticket.getInWarranty());
        if (ticket.getSupplier() != null) {
            dto.setSupplierName(ticket.getSupplier().getName());
        }
        dto.setExpectedReturnDate(ticket.getExpectedReturnDate());
        dto.setOverdue(isOverdue(ticket));
        dto.setReceivedAt(ticket.getReceivedAt());
        return dto;
    }

    public WarrantyPageDTO toPageDTO(Page<WarrantyTicket> ticketPage, Map<String, Long> statusCounts) {
        List<WarrantySummaryDTO> items = new ArrayList<>();
        for (WarrantyTicket ticket : ticketPage.getContent()) {
            items.add(toSummaryDTO(ticket));
        }
        WarrantyPageDTO dto = new WarrantyPageDTO();
        dto.setItems(items);
        dto.setPage(ticketPage.getNumber());
        dto.setSize(ticketPage.getSize());
        dto.setTotalElements(ticketPage.getTotalElements());
        dto.setTotalPages(ticketPage.getTotalPages());
        dto.setStatusCounts(statusCounts);
        return dto;
    }

    public CustomerWarrantyDTO toCustomerDTO(WarrantyTicket ticket, List<WarrantyStatusHistory> histories) {
        CustomerWarrantyDTO dto = new CustomerWarrantyDTO();
        dto.setId(ticket.getId());
        dto.setCode(ticket.getCode());
        dto.setProductName(ticket.getProductName());
        dto.setSerialNumber(ticket.getSerialNumber());
        dto.setStatus(ticket.getStatus().name());
        dto.setResolution(getResolutionName(ticket));
        dto.setReceivedAt(ticket.getReceivedAt());
        dto.setReturnedAt(ticket.getReturnedAt());
        List<CustomerWarrantyStepDTO> timeline = new ArrayList<>();
        for (WarrantyStatusHistory history : histories) {
            CustomerWarrantyStepDTO step = new CustomerWarrantyStepDTO();
            step.setStatus(history.getToStatus().name());
            step.setChangedAt(history.getChangedAt());
            timeline.add(step);
        }
        dto.setTimeline(timeline);
        return dto;
    }

    public boolean isOverdue(WarrantyTicket ticket) {
        if (ticket.getStatus() != WarrantyTicket.Status.SENT_TO_VENDOR) {
            return false;
        }
        if (ticket.getExpectedReturnDate() == null) {
            return false;
        }
        return ticket.getExpectedReturnDate().isBefore(LocalDate.now());
    }

    private List<WarrantyHistoryDTO> toHistoryList(List<WarrantyStatusHistory> histories) {
        List<WarrantyHistoryDTO> list = new ArrayList<>();
        for (WarrantyStatusHistory history : histories) {
            WarrantyHistoryDTO dto = new WarrantyHistoryDTO();
            if (history.getFromStatus() != null) {
                dto.setFromStatus(history.getFromStatus().name());
            }
            dto.setToStatus(history.getToStatus().name());
            dto.setNote(history.getNote());
            dto.setChangedBy(history.getChangedBy());
            dto.setChangedAt(history.getChangedAt());
            list.add(dto);
        }
        return list;
    }

    private String getResolutionName(WarrantyTicket ticket) {
        if (ticket.getResolution() == null) {
            return null;
        }
        return ticket.getResolution().name();
    }
}
