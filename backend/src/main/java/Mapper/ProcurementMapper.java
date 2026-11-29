package Mapper;

import DTO.CustomerLookupDTO;
import DTO.ProcurementDTO;
import DTO.ProcurementPageDTO;
import Model.Order;
import Model.ProcurementItem;
import Model.Users;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class ProcurementMapper {

    public ProcurementDTO toDTO(ProcurementItem item) {
        ProcurementDTO dto = new ProcurementDTO();
        dto.setId(item.getId());
        Order order = item.getOrder();
        if (order != null) {
            dto.setOrderId(order.getOrder_id());
            dto.setOrderCode(order.getOrderCode());
            dto.setOrderStatus(order.getStatus());
            dto.setCustomerName(order.getCustomerName());
        }
        if (item.getOrderDetail() != null) {
            dto.setOrderDetailId(item.getOrderDetail().getOrderDetail_id());
            dto.setLineType(item.getOrderDetail().getLineType());
            dto.setSpec(item.getOrderDetail().getSpec());
        }
        if (item.getProduct() != null) {
            dto.setProductId(item.getProduct().getProduct_id());
            dto.setProductSku(item.getProduct().getSku());
        }
        dto.setName(item.getName());
        dto.setQuantity(item.getQuantity());
        if (item.getSupplier() != null) {
            dto.setSupplierId(item.getSupplier().getId());
            dto.setSupplierName(item.getSupplier().getName());
        }
        dto.setPurchasePrice(item.getPurchasePrice());
        dto.setStatus(item.getStatus());
        dto.setExpectedDate(item.getExpectedDate());
        dto.setNote(item.getNote());
        if (item.getUpdatedBy() != null) {
            dto.setUpdatedByName(item.getUpdatedBy().getUser_name());
        }
        dto.setUpdatedAt(item.getUpdatedAt());
        dto.setCreatedAt(item.getCreatedAt());
        if (item.getStockReceipt() != null) {
            dto.setReceiptId(item.getStockReceipt().getId());
            dto.setReceiptCode(item.getStockReceipt().getReceiptCode());
        }
        return dto;
    }

    public ProcurementPageDTO toPageDTO(Page<ProcurementItem> itemPage) {
        List<ProcurementDTO> items = new ArrayList<>();
        for (ProcurementItem item : itemPage.getContent()) {
            items.add(toDTO(item));
        }
        ProcurementPageDTO dto = new ProcurementPageDTO();
        dto.setItems(items);
        dto.setPage(itemPage.getNumber());
        dto.setSize(itemPage.getSize());
        dto.setTotalElements(itemPage.getTotalElements());
        dto.setTotalPages(itemPage.getTotalPages());
        return dto;
    }

    public CustomerLookupDTO toCustomerDTO(Users user) {
        CustomerLookupDTO dto = new CustomerLookupDTO();
        dto.setId(user.getUser_id());
        dto.setName(user.getUser_name());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        return dto;
    }
}
