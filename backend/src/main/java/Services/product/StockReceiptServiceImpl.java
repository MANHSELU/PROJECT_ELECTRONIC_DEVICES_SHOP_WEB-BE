package Services.product;

import Util.InputRules;
import DTO.ReceiptLineInput;
import DTO.StockReceiptDTO;
import DTO.StockReceiptLineRequestDTO;
import DTO.StockReceiptPageDTO;
import DTO.StockReceiptRequestDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.StockLedgerService;
import Interface.StockReceiptService;
import Mapper.StockReceiptMapper;
import Model.Category;
import Model.Order;
import Model.Products;
import Model.StockMovement;
import Model.StockReceipt;
import Model.StockReceiptLine;
import Model.Supplier;
import Model.Users;
import Repository.category.CategoryRepository;
import Repository.product.ProductRepository;
import Repository.product.StockReceiptLineRepository;
import Repository.product.StockReceiptRepository;
import Repository.product.SupplierRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class StockReceiptServiceImpl implements StockReceiptService {
    private static final String REF_TYPE = "RECEIPT";

    @Autowired
    private StockReceiptRepository stockReceiptRepository;
    @Autowired
    private StockReceiptLineRepository stockReceiptLineRepository;
    @Autowired
    private SupplierRepository supplierRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private StockLedgerService stockLedgerService;
    @Autowired
    private StockReceiptMapper stockReceiptMapper;

    @Override
    @Transactional(readOnly = true)
    public StockReceiptPageDTO getReceipts(StockReceipt.Status status, Integer supplierId, LocalDate fromDate,
                                           LocalDate toDate, int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new AppException(ErrorCode.RECEIPT_PAGING_INVALID);
        }
        int supplierFilter = 0;
        if (supplierId != null) {
            supplierFilter = supplierId;
        }
        Page<StockReceipt> result = stockReceiptRepository.search(status, supplierFilter, fromDate, toDate,
                PageRequest.of(page, size));
        return stockReceiptMapper.toPageDTO(result);
    }

    @Override
    @Transactional(readOnly = true)
    public StockReceiptDTO getReceipt(int id) {
        StockReceipt receipt = stockReceiptRepository.findById(id).orElse(null);
        if (receipt == null) {
            throw new AppException(ErrorCode.RECEIPT_NOT_FOUND);
        }
        return toDTO(receipt);
    }

    @Override
    @Transactional
    public StockReceiptDTO createReceipt(StockReceiptRequestDTO request, String actorEmail) {
        if (request == null) {
            throw new AppException(ErrorCode.RECEIPT_LINES_REQUIRED);
        }
        List<StockReceiptLine> lines = buildLines(request.getLines());
        LocalDateTime now = LocalDateTime.now();

        StockReceipt receipt = new StockReceipt();
        receipt.setReceiptCode(generateReceiptCode(now));
        receipt.setSupplier(findSupplierOrNull(request.getSupplierId()));
        if (request.getReceivedDate() != null) {
            receipt.setReceivedDate(request.getReceivedDate());
        } else {
            receipt.setReceivedDate(now.toLocalDate());
        }
        receipt.setNote(trimOrNull(request.getNote()));
        receipt.setStatus(StockReceipt.Status.DRAFT);
        receipt.setTotalCost(sumCost(lines));
        receipt.setCreatedBy(findActor(actorEmail));
        receipt.setCreatedAt(now);
        stockReceiptRepository.save(receipt);

        saveLines(receipt, lines);
        return stockReceiptMapper.toDTO(receipt, lines);
    }

    @Override
    @Transactional
    public StockReceiptDTO updateReceipt(int id, StockReceiptRequestDTO request) {
        StockReceipt receipt = findForUpdate(id);
        if (receipt.getStatus() != StockReceipt.Status.DRAFT) {
            throw new AppException(ErrorCode.RECEIPT_NOT_DRAFT);
        }
        if (request == null) {
            throw new AppException(ErrorCode.RECEIPT_LINES_REQUIRED);
        }
        List<StockReceiptLine> lines = buildLines(request.getLines());

        receipt.setSupplier(findSupplierOrNull(request.getSupplierId()));
        if (request.getReceivedDate() != null) {
            receipt.setReceivedDate(request.getReceivedDate());
        }
        receipt.setNote(trimOrNull(request.getNote()));
        receipt.setTotalCost(sumCost(lines));
        stockReceiptRepository.save(receipt);

        stockReceiptLineRepository.deleteAllOfReceipt(receipt.getId());
        saveLines(receipt, lines);
        return stockReceiptMapper.toDTO(receipt, lines);
    }

    @Override
    @Transactional
    public StockReceiptDTO completeReceipt(int id, String actorEmail) {
        StockReceipt receipt = findForUpdate(id);
        if (receipt.getStatus() != StockReceipt.Status.DRAFT) {
            throw new AppException(ErrorCode.RECEIPT_NOT_DRAFT);
        }
        List<StockReceiptLine> lines = stockReceiptLineRepository.findAllOfReceipt(receipt.getId());
        if (lines.isEmpty()) {
            throw new AppException(ErrorCode.RECEIPT_LINES_REQUIRED);
        }
        String reason = "Nhập kho theo phiếu " + receipt.getReceiptCode();
        for (StockReceiptLine line : lines) {
            Products product = line.getProduct();
            if (product == null) {
                product = createHiddenProduct(line);
                line.setProduct(product);
                stockReceiptLineRepository.save(line);
            }
            stockLedgerService.increase(product, line.getQuantity(), StockMovement.Type.RECEIPT, REF_TYPE,
                    receipt.getId(), actorEmail, reason);
        }
        receipt.setStatus(StockReceipt.Status.COMPLETED);
        receipt.setCompletedAt(LocalDateTime.now());
        stockReceiptRepository.save(receipt);
        return stockReceiptMapper.toDTO(receipt, lines);
    }

    @Override
    @Transactional
    public StockReceiptDTO cancelReceipt(int id, String actorEmail, boolean isAdmin) {
        StockReceipt receipt = findForUpdate(id);
        if (receipt.getStatus() == StockReceipt.Status.CANCELLED) {
            throw new AppException(ErrorCode.RECEIPT_ALREADY_CANCELLED);
        }
        List<StockReceiptLine> lines = stockReceiptLineRepository.findAllOfReceipt(receipt.getId());
        if (receipt.getStatus() == StockReceipt.Status.COMPLETED) {
            if (!isAdmin) {
                throw new AppException(ErrorCode.RECEIPT_CANCEL_FORBIDDEN);
            }
            if (receipt.getOrder() != null) {
                throw new AppException(ErrorCode.RECEIPT_LINKED_TO_ORDER);
            }
            returnStock(receipt, lines, actorEmail);
        }
        receipt.setStatus(StockReceipt.Status.CANCELLED);
        receipt.setCancelledAt(LocalDateTime.now());
        stockReceiptRepository.save(receipt);
        return stockReceiptMapper.toDTO(receipt, lines);
    }

    @Override
    @Transactional
    public StockReceipt createCompletedForOrderArrival(Order order, List<ReceiptLineInput> lines, String actorEmail) {
        if (lines == null || lines.isEmpty()) {
            throw new AppException(ErrorCode.RECEIPT_LINES_REQUIRED);
        }
        List<StockReceiptLine> receiptLines = new ArrayList<>();
        for (ReceiptLineInput input : lines) {
            if (input == null || input.getQuantity() < 1) {
                throw new AppException(ErrorCode.RECEIPT_LINE_INVALID);
            }
            BigDecimal purchasePrice = input.getPurchasePrice();
            if (purchasePrice == null) {
                purchasePrice = BigDecimal.ZERO;
            }
            if (purchasePrice.compareTo(BigDecimal.ZERO) < 0) {
                throw new AppException(ErrorCode.RECEIPT_LINE_INVALID);
            }
            String name = trimOrNull(input.getName());
            if (name == null && input.getProduct() != null) {
                name = input.getProduct().getProduct_name();
            }
            if (name == null) {
                throw new AppException(ErrorCode.RECEIPT_LINE_INVALID);
            }
            StockReceiptLine line = new StockReceiptLine();
            line.setProduct(input.getProduct());
            line.setItemName(name);
            line.setQuantity(input.getQuantity());
            line.setPurchasePrice(purchasePrice);
            receiptLines.add(line);
        }

        LocalDateTime now = LocalDateTime.now();
        StockReceipt receipt = new StockReceipt();
        receipt.setReceiptCode(generateReceiptCode(now));
        receipt.setReceivedDate(now.toLocalDate());
        receipt.setOrder(order);
        if (order != null) {
            receipt.setNote("Hàng về cho đơn " + order.getOrderCode());
        }
        receipt.setStatus(StockReceipt.Status.COMPLETED);
        receipt.setTotalCost(sumCost(receiptLines));
        receipt.setCreatedBy(findActor(actorEmail));
        receipt.setCreatedAt(now);
        receipt.setCompletedAt(now);
        stockReceiptRepository.save(receipt);
        saveLines(receipt, receiptLines);

        String reason = "Nhập kho theo phiếu " + receipt.getReceiptCode();
        if (order != null) {
            reason = reason + " (hàng về cho đơn " + order.getOrderCode() + ")";
        }
        for (StockReceiptLine line : receiptLines) {
            if (line.getProduct() != null) {
                stockLedgerService.increase(line.getProduct(), line.getQuantity(), StockMovement.Type.RECEIPT,
                        REF_TYPE, receipt.getId(), actorEmail, reason);
            }
        }
        return receipt;
    }

    private void returnStock(StockReceipt receipt, List<StockReceiptLine> lines, String actorEmail) {
        Map<Integer, Integer> neededByProduct = new HashMap<>();
        for (StockReceiptLine line : lines) {
            if (line.getProduct() == null) {
                continue;
            }
            int productId = line.getProduct().getProduct_id();
            Integer current = neededByProduct.get(productId);
            if (current == null) {
                current = 0;
            }
            neededByProduct.put(productId, current + line.getQuantity());
        }
        for (Integer productId : neededByProduct.keySet()) {
            Integer stock = productRepository.findQuantityById(productId);
            if (stock == null || stock < neededByProduct.get(productId)) {
                throw new AppException(ErrorCode.RECEIPT_CANCEL_STOCK_INSUFFICIENT);
            }
        }
        String reason = "Hủy phiếu nhập " + receipt.getReceiptCode();
        for (StockReceiptLine line : lines) {
            if (line.getProduct() == null) {
                continue;
            }
            boolean decreased = stockLedgerService.decrease(line.getProduct(), line.getQuantity(),
                    StockMovement.Type.RECEIPT_CANCEL, REF_TYPE, receipt.getId(), actorEmail, reason);
            if (!decreased) {
                throw new AppException(ErrorCode.RECEIPT_CANCEL_STOCK_INSUFFICIENT);
            }
        }
    }

    private List<StockReceiptLine> buildLines(List<StockReceiptLineRequestDTO> requests) {
        if (requests == null || requests.isEmpty()) {
            throw new AppException(ErrorCode.RECEIPT_LINES_REQUIRED);
        }
        if (requests.size() > InputRules.MAX_LINES) {
            throw new AppException(ErrorCode.INPUT_INVALID, "Một phiếu nhập tối đa " + InputRules.MAX_LINES + " dòng");
        }
        List<StockReceiptLine> lines = new ArrayList<>();
        Set<String> newSkus = new HashSet<>();
        for (StockReceiptLineRequestDTO request : requests) {
            if (request == null || request.getQuantity() < 1) {
                throw new AppException(ErrorCode.RECEIPT_LINE_INVALID);
            }
            if (request.getPurchasePrice() == null || request.getPurchasePrice().compareTo(BigDecimal.ZERO) < 0) {
                throw new AppException(ErrorCode.RECEIPT_LINE_INVALID);
            }
            InputRules.requireQuantity(request.getQuantity(), InputRules.MAX_RECEIPT_QUANTITY, "Số lượng nhập");
            InputRules.requireMoney(request.getPurchasePrice(), "Giá nhập");
            StockReceiptLine line = new StockReceiptLine();
            line.setQuantity(request.getQuantity());
            line.setPurchasePrice(request.getPurchasePrice());
            if (request.getProductId() != null) {
                Products product = productRepository.findById(request.getProductId()).orElse(null);
                if (product == null) {
                    throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
                }
                line.setProduct(product);
                line.setItemName(product.getProduct_name());
            } else {
                fillNewProductLine(line, request, newSkus);
            }
            lines.add(line);
        }
        return lines;
    }

    private void fillNewProductLine(StockReceiptLine line, StockReceiptLineRequestDTO request, Set<String> newSkus) {
        String name = trimOrNull(request.getNewProductName());
        if (name == null) {
            throw new AppException(ErrorCode.RECEIPT_LINE_INVALID);
        }
        if (request.getPlannedSalePrice() != null && request.getPlannedSalePrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(ErrorCode.RECEIPT_LINE_INVALID);
        }
        InputRules.optionalText(name, "Tên hàng mới", InputRules.MAX_LINE_TEXT);
        if (request.getPlannedSalePrice() != null) {
            InputRules.requireMoney(request.getPlannedSalePrice(), "Giá bán dự kiến");
        }
        String sku = InputRules.optionalText(request.getNewProductSku(), "SKU", 64);
        if (sku != null) {
            if (productRepository.existsBySku(sku) || newSkus.contains(sku)) {
                throw new AppException(ErrorCode.RECEIPT_SKU_EXISTED);
            }
            newSkus.add(sku);
        }
        Category category = null;
        if (request.getNewProductCategoryId() != null) {
            category = categoryRepository.findById(request.getNewProductCategoryId()).orElse(null);
            if (category == null) {
                throw new AppException(ErrorCode.CATEGORY_NOT_FOUND);
            }
        }
        line.setItemName(name);
        line.setNewProductName(name);
        line.setNewProductSku(sku);
        line.setNewProductCategory(category);
        line.setPlannedSalePrice(request.getPlannedSalePrice());
    }

    private Products createHiddenProduct(StockReceiptLine line) {
        if (line.getNewProductSku() != null && productRepository.existsBySku(line.getNewProductSku())) {
            throw new AppException(ErrorCode.RECEIPT_SKU_EXISTED);
        }
        Products product = new Products();
        product.setProduct_name(line.getNewProductName());
        product.setSku(line.getNewProductSku());
        product.setCategory(line.getNewProductCategory());
        if (line.getPlannedSalePrice() != null) {
            product.setProduct_price(line.getPlannedSalePrice());
        } else {
            product.setProduct_price(BigDecimal.ZERO);
        }
        product.setQuantity(0);
        product.setIs_active(false);
        product.setCreated_at(LocalDateTime.now());
        return productRepository.saveAndFlush(product);
    }

    private void saveLines(StockReceipt receipt, List<StockReceiptLine> lines) {
        for (StockReceiptLine line : lines) {
            line.setReceipt(receipt);
            stockReceiptLineRepository.save(line);
        }
    }

    private BigDecimal sumCost(List<StockReceiptLine> lines) {
        BigDecimal total = BigDecimal.ZERO;
        for (StockReceiptLine line : lines) {
            BigDecimal lineTotal = line.getPurchasePrice().multiply(BigDecimal.valueOf(line.getQuantity()));
            total = total.add(lineTotal);
        }
        return total;
    }

    private String generateReceiptCode(LocalDateTime now) {
        String prefix = "PN" + now.format(DateTimeFormatter.ofPattern("yyyyMMdd")) + "-";
        long count = stockReceiptRepository.countByReceiptCodeStartingWith(prefix);
        return prefix + String.format("%04d", count + 1);
    }

    private StockReceipt findForUpdate(int id) {
        StockReceipt receipt = stockReceiptRepository.findByIdForUpdate(id);
        if (receipt == null) {
            throw new AppException(ErrorCode.RECEIPT_NOT_FOUND);
        }
        return receipt;
    }

    private Supplier findSupplierOrNull(Integer supplierId) {
        if (supplierId == null) {
            return null;
        }
        Supplier supplier = supplierRepository.findById(supplierId).orElse(null);
        if (supplier == null) {
            throw new AppException(ErrorCode.SUPPLIER_NOT_FOUND);
        }
        return supplier;
    }

    private Users findActor(String actorEmail) {
        if (actorEmail == null || actorEmail.trim().isEmpty()) {
            return null;
        }
        return userRepository.findByEmail(actorEmail);
    }

    private StockReceiptDTO toDTO(StockReceipt receipt) {
        List<StockReceiptLine> lines = stockReceiptLineRepository.findAllOfReceipt(receipt.getId());
        return stockReceiptMapper.toDTO(receipt, lines);
    }

    private String trimOrNull(String text) {
        if (text == null) {
            return null;
        }
        String trimmed = text.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed;
    }
}
