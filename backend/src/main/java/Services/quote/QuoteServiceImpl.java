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
import Util.InputRules;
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
    private static final int MAX_VALID_DAYS = 90;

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
        if (request == null) {
            throw new AppException(ErrorCode.QUOTE_INFO_INVALID);
        }
        String customerName = checkCustomerName(request.getCustomerName());
        String customerPhone = InputRules.requirePhone(request.getCustomerPhone());
        String customerNote = InputRules.optionalText(request.getCustomerNote(), "Nhu cầu của khách", InputRules.MAX_NOTE);
        String note = InputRules.optionalText(request.getNote(), "Ghi chú nội bộ", InputRules.MAX_NOTE);
        if (request.getLines() == null || request.getLines().isEmpty()) {
            throw new AppException(ErrorCode.QUOTE_INFO_INVALID);
        }
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime validUntil = request.getValidUntil();
        if (validUntil == null) {
            validUntil = now.plusDays(DEFAULT_VALID_DAYS);
        } else {
            checkValidUntil(validUntil, now);
        }
        List<QuoteLine> lines = buildLines(request.getLines(), new ArrayList<>());

        Quote quote = new Quote();
        quote.setQuoteCode(generateQuoteCode(now));
        quote.setCustomer(findCustomer(request.getCustomerId()));
        quote.setCustomerName(customerName);
        quote.setCustomerPhone(customerPhone);
        quote.setCustomerNote(customerNote);
        quote.setNote(note);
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
        if (request.getValidUntil() != null) {
            checkValidUntil(request.getValidUntil(), now);
        }
        if (quote.getStatus() == Quote.Status.EXPIRED && request.getValidUntil() == null) {
            throw new AppException(ErrorCode.QUOTE_EXPIRED_NEED_EXTEND);
        }
        if (request.getCustomerName() != null) {
            quote.setCustomerName(checkCustomerName(request.getCustomerName()));
            quote.setCustomer(findCustomer(request.getCustomerId()));
        }
        if (request.getCustomerPhone() != null) {
            quote.setCustomerPhone(InputRules.requirePhone(request.getCustomerPhone()));
        }
        if (request.getCustomerNote() != null) {
            quote.setCustomerNote(InputRules.optionalText(request.getCustomerNote(), "Nhu cầu của khách", InputRules.MAX_NOTE));
        }
        if (request.getNote() != null) {
            quote.setNote(InputRules.optionalText(request.getNote(), "Ghi chú nội bộ", InputRules.MAX_NOTE));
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
            List<QuoteLine> oldLines = quoteLineRepository.findLinesOfQuote(quote.getId());
            List<QuoteLine> lines = buildLines(request.getLines(), oldLines);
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

    private String checkCustomerName(String name) {
        return InputRules.requireText(name, "Tên khách hàng", InputRules.MIN_NAME, InputRules.MAX_NAME);
    }

    private void checkValidUntil(LocalDateTime validUntil, LocalDateTime now) {
        if (!validUntil.isAfter(now) || validUntil.isAfter(now.plusDays(MAX_VALID_DAYS))) {
            throw new AppException(ErrorCode.QUOTE_VALID_UNTIL_INVALID);
        }
    }

    private List<QuoteLine> buildLines(List<QuoteLineRequestDTO> requests, List<QuoteLine> oldLines) {
        if (requests.size() > InputRules.MAX_LINES) {
            throw new AppException(ErrorCode.INPUT_INVALID, "Một báo giá tối đa " + InputRules.MAX_LINES + " dòng");
        }
        List<QuoteLine> lines = new ArrayList<>();
        List<Integer> productIds = new ArrayList<>();
        int sortOrder = 0;
        for (QuoteLineRequestDTO request : requests) {
            QuoteLine line = buildLine(request, oldLines);
            if (line.getProduct() != null) {
                Integer productId = line.getProduct().getProduct_id();
                if (productIds.contains(productId)) {
                    throw new AppException(ErrorCode.INPUT_INVALID, "Sản phẩm " + line.getName() + " bị trùng dòng, hãy gộp số lượng");
                }
                productIds.add(productId);
            }
            line.setSortOrder(sortOrder);
            sortOrder = sortOrder + 1;
            lines.add(line);
        }
        InputRules.requireTotal(sumLines(lines));
        return lines;
    }

    private QuoteLine buildLine(QuoteLineRequestDTO request, List<QuoteLine> oldLines) {
        if (request == null || request.getLineType() == null) {
            throw new AppException(ErrorCode.QUOTE_LINE_INVALID);
        }
        InputRules.requireQuantity(request.getQuantity(), InputRules.MAX_SALE_QUANTITY, "Số lượng");
        int quantity = request.getQuantity();
        QuoteLine line = new QuoteLine();
        line.setLineType(request.getLineType());
        line.setQuantity(quantity);
        line.setSpec(InputRules.optionalText(request.getSpec(), "Thông số", InputRules.MAX_NOTE));
        line.setNote(InputRules.optionalText(request.getNote(), "Ghi chú dòng", InputRules.MAX_NOTE));
        String name = InputRules.optionalText(request.getName(), "Tên hàng", InputRules.MAX_LINE_TEXT);

        if (request.getLineType() == QuoteLine.LineType.STOCK) {
            fillStockLine(line, request.getProductId(), name, oldLines);
        } else {
            if (name == null) {
                throw new AppException(ErrorCode.QUOTE_LINE_INVALID);
            }
            InputRules.requirePositiveMoney(request.getUnitPrice(), "Đơn giá");
            Integer warranty = request.getWarrantyMonths();
            if (warranty != null && (warranty < 0 || warranty > InputRules.MAX_WARRANTY_MONTHS)) {
                throw new AppException(ErrorCode.INPUT_INVALID, "Bảo hành phải từ 0 đến 120 tháng");
            }
            line.setProduct(null);
            line.setName(name);
            line.setUnitPrice(request.getUnitPrice());
            line.setWarrantyMonths(warranty);
        }
        return line;
    }

    private void fillStockLine(QuoteLine line, Integer productId, String name, List<QuoteLine> oldLines) {
        if (productId == null) {
            throw new AppException(ErrorCode.QUOTE_LINE_INVALID);
        }
        Products product = productRepository.findById(productId).orElse(null);
        if (product == null) {
            throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
        }
        QuoteLine oldLine = findOldLine(oldLines, productId);
        if (oldLine == null && !product.isIs_active()) {
            throw new AppException(ErrorCode.INPUT_INVALID, "Sản phẩm " + product.getProduct_name() + " đang bị ẩn, không báo giá được");
        }
        line.setProduct(product);
        if (name == null) {
            line.setName(product.getProduct_name());
        } else {
            line.setName(name);
        }
        line.setWarrantyMonths(product.getWarrantyMonths());
        if (oldLine != null && oldLine.getQuantity() == line.getQuantity()) {
            line.setUnitPrice(oldLine.getUnitPrice());
        } else {
            List<PriceTier> tiers = priceTierRepository.findByProductOrderByMinQtyAsc(product);
            line.setUnitPrice(PriceCalculator.getUnitPrice(product.getProduct_price(), line.getQuantity(), tiers));
        }
    }

    private QuoteLine findOldLine(List<QuoteLine> oldLines, int productId) {
        for (QuoteLine oldLine : oldLines) {
            if (oldLine.getProduct() != null && oldLine.getProduct().getProduct_id() == productId) {
                return oldLine;
            }
        }
        return null;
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

}
