package Mapper;

import DTO.PublicQuoteDTO;
import DTO.PublicQuoteLineDTO;
import DTO.QuoteDTO;
import DTO.QuoteLineDTO;
import DTO.QuotePageDTO;
import DTO.QuoteSummaryDTO;
import Model.Quote;
import Model.QuoteLine;
import Util.ProductImageUtil;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Component
public class QuoteMapper {
    public static final String IN_STOCK = "IN_STOCK";
    public static final String NEED_ORDER = "NEED_ORDER";
    public static final String CUSTOM = "CUSTOM";

    public QuoteDTO toDTO(Quote quote, List<QuoteLine> lines) {
        QuoteDTO dto = new QuoteDTO();
        dto.setId(quote.getId());
        dto.setQuoteCode(quote.getQuoteCode());
        if (quote.getCustomer() != null) {
            dto.setCustomerId(quote.getCustomer().getUser_id());
        }
        dto.setCustomerName(quote.getCustomerName());
        dto.setCustomerPhone(quote.getCustomerPhone());
        dto.setCustomerNote(quote.getCustomerNote());
        dto.setStatus(getShownStatus(quote));
        dto.setExpired(isExpired(quote));
        dto.setValidUntil(quote.getValidUntil());
        dto.setShareToken(quote.getShareToken());
        dto.setNote(quote.getNote());
        dto.setSubtotal(quote.getSubtotal());
        dto.setCreatedBy(getCreatorName(quote));
        dto.setCreatedAt(quote.getCreatedAt());
        dto.setUpdatedAt(quote.getUpdatedAt());
        List<QuoteLineDTO> lineDTOs = new ArrayList<>();
        for (QuoteLine line : lines) {
            lineDTOs.add(toLineDTO(line));
        }
        dto.setLines(lineDTOs);
        return dto;
    }

    public QuoteLineDTO toLineDTO(QuoteLine line) {
        QuoteLineDTO dto = new QuoteLineDTO();
        dto.setId(line.getId());
        dto.setLineType(line.getLineType());
        if (line.getProduct() != null) {
            dto.setProductId(line.getProduct().getProduct_id());
            dto.setSku(line.getProduct().getSku());
            dto.setStockQuantity(line.getProduct().getQuantity());
        }
        dto.setName(line.getName());
        dto.setSpec(line.getSpec());
        dto.setQuantity(line.getQuantity());
        dto.setUnitPrice(line.getUnitPrice());
        dto.setLineTotal(getLineTotal(line));
        dto.setWarrantyMonths(line.getWarrantyMonths());
        dto.setNote(line.getNote());
        dto.setAvailability(getAvailability(line));
        dto.setImageUrl(ProductImageUtil.getFirstImageUrl(line.getProduct()));
        return dto;
    }

    public QuoteSummaryDTO toSummaryDTO(Quote quote) {
        QuoteSummaryDTO dto = new QuoteSummaryDTO();
        dto.setId(quote.getId());
        dto.setQuoteCode(quote.getQuoteCode());
        dto.setCustomerName(quote.getCustomerName());
        dto.setCustomerPhone(quote.getCustomerPhone());
        dto.setStatus(getShownStatus(quote));
        dto.setSubtotal(quote.getSubtotal());
        dto.setValidUntil(quote.getValidUntil());
        dto.setCreatedBy(getCreatorName(quote));
        dto.setCreatedAt(quote.getCreatedAt());
        return dto;
    }

    public QuotePageDTO toPageDTO(Page<Quote> quotePage) {
        List<QuoteSummaryDTO> items = new ArrayList<>();
        for (Quote quote : quotePage.getContent()) {
            items.add(toSummaryDTO(quote));
        }
        QuotePageDTO dto = new QuotePageDTO();
        dto.setItems(items);
        dto.setPage(quotePage.getNumber());
        dto.setSize(quotePage.getSize());
        dto.setTotalElements(quotePage.getTotalElements());
        dto.setTotalPages(quotePage.getTotalPages());
        return dto;
    }

    public PublicQuoteDTO toPublicDTO(Quote quote, List<QuoteLine> lines) {
        PublicQuoteDTO dto = new PublicQuoteDTO();
        dto.setQuoteCode(quote.getQuoteCode());
        dto.setCustomerName(quote.getCustomerName());
        dto.setCustomerPhone(quote.getCustomerPhone());
        dto.setCustomerNote(quote.getCustomerNote());
        dto.setStatus(getShownStatus(quote));
        dto.setExpired(isExpired(quote));
        dto.setValidUntil(quote.getValidUntil());
        dto.setSubtotal(quote.getSubtotal());
        dto.setCreatedAt(quote.getCreatedAt());
        dto.setUpdatedAt(quote.getUpdatedAt());
        List<PublicQuoteLineDTO> lineDTOs = new ArrayList<>();
        for (QuoteLine line : lines) {
            PublicQuoteLineDTO lineDTO = new PublicQuoteLineDTO();
            lineDTO.setLineType(line.getLineType());
            if (line.getProduct() != null) {
                lineDTO.setProductId(line.getProduct().getProduct_id());
            }
            lineDTO.setName(line.getName());
            lineDTO.setSpec(line.getSpec());
            lineDTO.setQuantity(line.getQuantity());
            lineDTO.setUnitPrice(line.getUnitPrice());
            lineDTO.setLineTotal(getLineTotal(line));
            lineDTO.setWarrantyMonths(line.getWarrantyMonths());
            lineDTO.setNote(line.getNote());
            lineDTO.setAvailability(getAvailability(line));
            lineDTO.setImageUrl(ProductImageUtil.getFirstImageUrl(line.getProduct()));
            lineDTOs.add(lineDTO);
        }
        dto.setLines(lineDTOs);
        return dto;
    }

    public boolean isExpired(Quote quote) {
        if (quote.getStatus() == Quote.Status.EXPIRED) {
            return true;
        }
        if (quote.getStatus() == Quote.Status.ORDERED || quote.getStatus() == Quote.Status.CANCELLED) {
            return false;
        }
        if (quote.getValidUntil() == null) {
            return false;
        }
        return quote.getValidUntil().isBefore(LocalDateTime.now());
    }

    public Quote.Status getShownStatus(Quote quote) {
        if (quote.getStatus() == Quote.Status.SENT && isExpired(quote)) {
            return Quote.Status.EXPIRED;
        }
        return quote.getStatus();
    }

    private String getAvailability(QuoteLine line) {
        if (line.getLineType() == QuoteLine.LineType.CUSTOM || line.getProduct() == null) {
            return CUSTOM;
        }
        if (line.getProduct().getQuantity() >= line.getQuantity()) {
            return IN_STOCK;
        }
        return NEED_ORDER;
    }

    private BigDecimal getLineTotal(QuoteLine line) {
        if (line.getUnitPrice() == null) {
            return BigDecimal.ZERO;
        }
        return line.getUnitPrice().multiply(BigDecimal.valueOf(line.getQuantity()));
    }

    private String getCreatorName(Quote quote) {
        if (quote.getCreatedBy() == null) {
            return null;
        }
        return quote.getCreatedBy().getUser_name();
    }
}
