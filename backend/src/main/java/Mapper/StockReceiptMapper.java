package Mapper;

import DTO.StockReceiptDTO;
import DTO.StockReceiptLineDTO;
import DTO.StockReceiptPageDTO;
import DTO.StockReceiptSummaryDTO;
import Model.StockReceipt;
import Model.StockReceiptLine;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Component
public class StockReceiptMapper {

    public StockReceiptDTO toDTO(StockReceipt receipt, List<StockReceiptLine> lines) {
        StockReceiptDTO dto = new StockReceiptDTO();
        dto.setId(receipt.getId());
        dto.setReceiptCode(receipt.getReceiptCode());
        if (receipt.getSupplier() != null) {
            dto.setSupplierId(receipt.getSupplier().getId());
            dto.setSupplierName(receipt.getSupplier().getName());
        }
        dto.setReceivedDate(receipt.getReceivedDate());
        dto.setNote(receipt.getNote());
        dto.setStatus(receipt.getStatus());
        dto.setTotalCost(receipt.getTotalCost());
        if (receipt.getOrder() != null) {
            dto.setOrderId(receipt.getOrder().getOrder_id());
            dto.setOrderCode(receipt.getOrder().getOrderCode());
        }
        if (receipt.getCreatedBy() != null) {
            dto.setCreatedBy(receipt.getCreatedBy().getUser_name());
        }
        dto.setCreatedAt(receipt.getCreatedAt());
        dto.setCompletedAt(receipt.getCompletedAt());
        dto.setCancelledAt(receipt.getCancelledAt());
        List<StockReceiptLineDTO> lineDTOs = new ArrayList<>();
        for (StockReceiptLine line : lines) {
            lineDTOs.add(toLineDTO(line));
        }
        dto.setLines(lineDTOs);
        return dto;
    }

    public StockReceiptLineDTO toLineDTO(StockReceiptLine line) {
        StockReceiptLineDTO dto = new StockReceiptLineDTO();
        dto.setId(line.getId());
        if (line.getProduct() != null) {
            dto.setProductId(line.getProduct().getProduct_id());
            dto.setSku(line.getProduct().getSku());
        }
        dto.setName(line.getItemName());
        dto.setNewProductName(line.getNewProductName());
        dto.setNewProductSku(line.getNewProductSku());
        if (line.getNewProductCategory() != null) {
            dto.setNewProductCategoryId(line.getNewProductCategory().getCategory_id());
        }
        dto.setPlannedSalePrice(line.getPlannedSalePrice());
        dto.setQuantity(line.getQuantity());
        dto.setPurchasePrice(line.getPurchasePrice());
        BigDecimal lineTotal = line.getPurchasePrice().multiply(BigDecimal.valueOf(line.getQuantity()));
        dto.setLineTotal(lineTotal);
        return dto;
    }

    public StockReceiptSummaryDTO toSummaryDTO(StockReceipt receipt) {
        StockReceiptSummaryDTO dto = new StockReceiptSummaryDTO();
        dto.setId(receipt.getId());
        dto.setReceiptCode(receipt.getReceiptCode());
        if (receipt.getSupplier() != null) {
            dto.setSupplierId(receipt.getSupplier().getId());
            dto.setSupplierName(receipt.getSupplier().getName());
        }
        dto.setReceivedDate(receipt.getReceivedDate());
        dto.setStatus(receipt.getStatus());
        dto.setTotalCost(receipt.getTotalCost());
        if (receipt.getOrder() != null) {
            dto.setOrderCode(receipt.getOrder().getOrderCode());
        }
        if (receipt.getCreatedBy() != null) {
            dto.setCreatedBy(receipt.getCreatedBy().getUser_name());
        }
        dto.setCreatedAt(receipt.getCreatedAt());
        dto.setCompletedAt(receipt.getCompletedAt());
        return dto;
    }

    public StockReceiptPageDTO toPageDTO(Page<StockReceipt> receiptPage) {
        List<StockReceiptSummaryDTO> items = new ArrayList<>();
        for (StockReceipt receipt : receiptPage.getContent()) {
            items.add(toSummaryDTO(receipt));
        }
        StockReceiptPageDTO dto = new StockReceiptPageDTO();
        dto.setItems(items);
        dto.setPage(receiptPage.getNumber());
        dto.setSize(receiptPage.getSize());
        dto.setTotalElements(receiptPage.getTotalElements());
        dto.setTotalPages(receiptPage.getTotalPages());
        return dto;
    }
}
