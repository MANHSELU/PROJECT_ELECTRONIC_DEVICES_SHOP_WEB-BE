package Services.quote;

import DTO.PublicQuoteDTO;
import DTO.QuoteDTO;
import DTO.QuoteLineRequestDTO;
import DTO.QuotePageDTO;
import DTO.QuoteRequestDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.QuoteService;
import Mapper.QuoteMapper;
import Model.Order;
import Model.PriceTier;
import Model.Products;
import Model.Quote;
import Model.QuoteLine;
import Model.Users;
import Repository.product.PriceTierRepository;
import Repository.product.ProductRepository;
import Repository.quote.QuoteLineRepository;
import Repository.quote.QuoteRepository;
import Repository.user.UserRepository;
import Util.PriceCalculator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class QuoteServiceImpl implements QuoteService {
    private static final int DEFAULT_VALID_DAYS = 3;

    @Autowired
    private QuoteRepository quoteRepository;
    @Autowired
    private QuoteLineRepository quoteLineRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private PriceTierRepository priceTierRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private QuoteMapper quoteMapper;

    @Override
    @Transactional
    public QuotePageDTO listQuotes(String status, String keyword, int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new AppException(ErrorCode.QUOTE_PAGING_INVALID);
        }
        Quote.Status statusFilter = parseStatus(status);
        String keywordFilter = null;
        if (keyword != null && !keyword.trim().isEmpty()) {
            keywordFilter = "%" + keyword.trim().toLowerCase() + "%";
        }
        expireOverdueQuotes();
        Page<Quote> result = quoteRepository.search(statusFilter, keywordFilter, PageRequest.of(page, size));
        return quoteMapper.toPageDTO(result);
    }

    @Override
    @Transactional
    public QuoteDTO getQuote(int id) {
        expireOverdueQuotes();
        Quote quote = findQuote(id);
        return toDTO(quote);
    }

    @Override
    @Transactional
    public QuoteDTO createQuote(String actorEmail, QuoteRequestDTO request) {
        if (request == null || isBlank(request.getCustomerName())) {
            throw new AppException(ErrorCode.QUOTE_INFO_INVALID);
        }
        if (request.getLines() == null || request.getLines().isEmpty()) {
            throw new AppException(ErrorCode.QUOTE_INFO_INVALID);
        }
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime validUntil = request.getValidUntil();
        if (validUntil == null) {
            validUntil = now.plusDays(DEFAULT_VALID_DAYS);
        } else if (!validUntil.isAfter(now)) {
            throw new AppException(ErrorCode.QUOTE_VALID_UNTIL_INVALID);
        }
        List<QuoteLine> lines = buildLines(request.getLines());

        Quote quote = new Quote();
        quote.setQuoteCode(generateQuoteCode(now));
        quote.setCustomer(findCustomer(request.getCustomerId()));
        quote.setCustomerName(request.getCustomerName().trim());
        quote.setCustomerPhone(trimOrNull(request.getCustomerPhone()));
        quote.setCustomerNote(request.getCustomerNote());
        quote.setNote(request.getNote());
        quote.setCreatedBy(userRepository.findByEmail(actorEmail));
        quote.setStatus(Quote.Status.DRAFT);
        quote.setValidUntil(validUntil);
        quote.setShareToken(UUID.randomUUID().toString());
        quote.setSubtotal(sumLines(lines));
        quote.setCreatedAt(now);
        quote.setUpdatedAt(now);
        quoteRepository.save(quote);
        saveLines(quote, lines);
        return toDTO(quote);
    }

    @Override
    @Transactional
    public QuoteDTO updateQuote(int id, QuoteRequestDTO request) {
        expireOverdueQuotes();
        Quote quote = findQuote(id);
        if (quote.getStatus() == Quote.Status.ORDERED || quote.getStatus() == Quote.Status.CANCELLED) {
            throw new AppException(ErrorCode.QUOTE_NOT_EDITABLE);
        }
        if (request == null) {
            throw new AppException(ErrorCode.QUOTE_INFO_INVALID);
        }
        LocalDateTime now = LocalDateTime.now();
        if (request.getValidUntil() != null && !request.getValidUntil().isAfter(now)) {
            throw new AppException(ErrorCode.QUOTE_VALID_UNTIL_INVALID);
        }
        if (quote.getStatus() == Quote.Status.EXPIRED && request.getValidUntil() == null) {
            throw new AppException(ErrorCode.QUOTE_EXPIRED_NEED_EXTEND);
        }
        if (request.getCustomerName() != null) {
            if (isBlank(request.getCustomerName())) {
                throw new AppException(ErrorCode.QUOTE_INFO_INVALID);
            }
            quote.setCustomerName(request.getCustomerName().trim());
        }
        if (request.getCustomerId() != null) {
            quote.setCustomer(findCustomer(request.getCustomerId()));
        }
        if (request.getCustomerPhone() != null) {
            quote.setCustomerPhone(trimOrNull(request.getCustomerPhone()));
        }
        if (request.getCustomerNote() != null) {
            quote.setCustomerNote(request.getCustomerNote());
        }
        if (request.getNote() != null) {
            quote.setNote(request.getNote());
        }
        if (request.getValidUntil() != null) {
            quote.setValidUntil(request.getValidUntil());
            if (quote.getStatus() == Quote.Status.EXPIRED) {
                quote.setStatus(Quote.Status.SENT);
            }
        }
        if (request.getLines() != null) {
            if (request.getLines().isEmpty()) {
                throw new AppException(ErrorCode.QUOTE_INFO_INVALID);
            }
            List<QuoteLine> lines = buildLines(request.getLines());
            quoteLineRepository.deleteLinesOfQuote(quote.getId());
            saveLines(quote, lines);
            quote.setSubtotal(sumLines(lines));
        }
        quote.setUpdatedAt(now);
        quoteRepository.save(quote);
        return toDTO(quote);
    }

    @Override
    @Transactional
    public QuoteDTO sendQuote(int id) {
        Quote quote = findQuote(id);
        if (quote.getStatus() != Quote.Status.DRAFT) {
            throw new AppException(ErrorCode.QUOTE_STATUS_INVALID);
        }
        LocalDateTime now = LocalDateTime.now();
        if (quote.getValidUntil() == null || !quote.getValidUntil().isAfter(now)) {
            throw new AppException(ErrorCode.QUOTE_VALID_UNTIL_INVALID);
        }
        quote.setStatus(Quote.Status.SENT);
        quote.setUpdatedAt(now);
        quoteRepository.save(quote);
        return toDTO(quote);
    }

    @Override
    @Transactional
    public QuoteDTO cancelQuote(int id) {
        Quote quote = findQuote(id);
        if (quote.getStatus() == Quote.Status.ORDERED || quote.getStatus() == Quote.Status.CANCELLED) {
            throw new AppException(ErrorCode.QUOTE_STATUS_INVALID);
        }
        quote.setStatus(Quote.Status.CANCELLED);
        quote.setUpdatedAt(LocalDateTime.now());
        quoteRepository.save(quote);
        return toDTO(quote);
    }

    @Override
    @Transactional
    public PublicQuoteDTO viewQuote(String shareToken) {
        if (isBlank(shareToken)) {
            throw new AppException(ErrorCode.QUOTE_NOT_FOUND);
        }
        expireOverdueQuotes();
        Quote quote = quoteRepository.findByShareToken(shareToken);
        if (quote == null || quote.getStatus() == Quote.Status.DRAFT) {
            throw new AppException(ErrorCode.QUOTE_NOT_FOUND);
        }
        List<QuoteLine> lines = quoteLineRepository.findLinesOfQuote(quote.getId());
        return quoteMapper.toPublicDTO(quote, lines);
    }

    @Override
    @Transactional
    public void markOrdered(int quoteId, Order order) {
        Quote quote = findQuote(quoteId);
        if (quote.getStatus() != Quote.Status.DRAFT && quote.getStatus() != Quote.Status.SENT) {
            throw new AppException(ErrorCode.QUOTE_CANNOT_ORDER);
        }
        LocalDateTime now = LocalDateTime.now();
        if (quote.getValidUntil() != null && quote.getValidUntil().isBefore(now)) {
            throw new AppException(ErrorCode.QUOTE_CANNOT_ORDER);
        }
        quote.setStatus(Quote.Status.ORDERED);
        quote.setUpdatedAt(now);
        quoteRepository.save(quote);
        if (order != null) {
            order.setQuote(quote);
        }
    }

    @Override
    @Transactional
    public int expireOverdueQuotes() {
        return quoteRepository.expireOverdue(Quote.Status.SENT, Quote.Status.EXPIRED, LocalDateTime.now());
    }

    private QuoteDTO toDTO(Quote quote) {
        List<QuoteLine> lines = quoteLineRepository.findLinesOfQuote(quote.getId());
        return quoteMapper.toDTO(quote, lines);
    }

    private Quote findQuote(int id) {
        Quote quote = quoteRepository.findById(id).orElse(null);
        if (quote == null) {
            throw new AppException(ErrorCode.QUOTE_NOT_FOUND);
        }
        return quote;
    }

    private Users findCustomer(Integer customerId) {
        if (customerId == null) {
            return null;
        }
        Users customer = userRepository.findById(customerId).orElse(null);
        if (customer == null) {
            throw new AppException(ErrorCode.QUOTE_CUSTOMER_NOT_FOUND);
        }
        return customer;
    }

    private Quote.Status parseStatus(String status) {
        if (isBlank(status)) {
            return null;
        }
        for (Quote.Status value : Quote.Status.values()) {
            if (value.name().equalsIgnoreCase(status.trim())) {
                return value;
            }
        }
        throw new AppException(ErrorCode.QUOTE_FILTER_INVALID);
    }

    private List<QuoteLine> buildLines(List<QuoteLineRequestDTO> requests) {
        List<QuoteLine> lines = new ArrayList<>();
        int sortOrder = 0;
        for (QuoteLineRequestDTO request : requests) {
            QuoteLine line = buildLine(request);
            line.setSortOrder(sortOrder);
            sortOrder = sortOrder + 1;
            lines.add(line);
        }
        return lines;
    }

    private QuoteLine buildLine(QuoteLineRequestDTO request) {
        if (request == null || request.getLineType() == null) {
            throw new AppException(ErrorCode.QUOTE_LINE_INVALID);
        }
        if (request.getQuantity() == null || request.getQuantity() < 1) {
            throw new AppException(ErrorCode.QUOTE_LINE_INVALID);
        }
        if (request.getUnitPrice() != null && request.getUnitPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.QUOTE_LINE_INVALID);
        }
        if (request.getWarrantyMonths() != null && request.getWarrantyMonths() < 0) {
            throw new AppException(ErrorCode.QUOTE_LINE_INVALID);
        }
        int quantity = request.getQuantity();
        QuoteLine line = new QuoteLine();
        line.setLineType(request.getLineType());
        line.setQuantity(quantity);
        line.setSpec(request.getSpec());
        line.setWarrantyMonths(request.getWarrantyMonths());
        line.setNote(request.getNote());

        if (request.getLineType() == QuoteLine.LineType.STOCK) {
            if (request.getProductId() == null) {
                throw new AppException(ErrorCode.QUOTE_LINE_INVALID);
            }
            Products product = productRepository.findById(request.getProductId()).orElse(null);
            if (product == null) {
                throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
            }
            line.setProduct(product);
            if (request.getWarrantyMonths() == null) {
                line.setWarrantyMonths(product.getWarrantyMonths());
            }
            if (isBlank(request.getName())) {
                line.setName(product.getProduct_name());
            } else {
                line.setName(request.getName().trim());
            }
            if (request.getUnitPrice() != null) {
                line.setUnitPrice(request.getUnitPrice());
            } else {
                List<PriceTier> tiers = priceTierRepository.findByProductOrderByMinQtyAsc(product);
                line.setUnitPrice(PriceCalculator.getUnitPrice(product.getProduct_price(), quantity, tiers));
            }
        } else {
            if (isBlank(request.getName()) || request.getUnitPrice() == null) {
                throw new AppException(ErrorCode.QUOTE_LINE_INVALID);
            }
            line.setProduct(null);
            line.setName(request.getName().trim());
            line.setUnitPrice(request.getUnitPrice());
        }
        return line;
    }

    private void saveLines(Quote quote, List<QuoteLine> lines) {
        for (QuoteLine line : lines) {
            line.setQuote(quote);
            quoteLineRepository.save(line);
        }
    }

    private BigDecimal sumLines(List<QuoteLine> lines) {
        BigDecimal total = BigDecimal.ZERO;
        for (QuoteLine line : lines) {
            BigDecimal lineTotal = line.getUnitPrice().multiply(BigDecimal.valueOf(line.getQuantity()));
            total = total.add(lineTotal);
        }
        return total;
    }

    private String generateQuoteCode(LocalDateTime now) {
        String prefix = "BG" + now.format(DateTimeFormatter.ofPattern("yyyyMMdd")) + "-";
        long count = quoteRepository.countByQuoteCodeStartingWith(prefix);
        return prefix + String.format("%04d", count + 1);
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private String trimOrNull(String value) {
        if (isBlank(value)) {
            return null;
        }
        return value.trim();
    }
}
