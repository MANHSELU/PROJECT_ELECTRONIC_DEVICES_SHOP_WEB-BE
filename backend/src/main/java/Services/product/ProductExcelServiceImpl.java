package Services.product;

import Util.InputRules;
import DTO.AdminProductRequestDTO;
import DTO.ExcelImportResultDTO;
import DTO.ExcelRowErrorDTO;
import Interface.ProductExcelService;
import Model.Category;
import Model.PriceTier;
import Model.Products;
import Repository.category.CategoryRepository;
import Repository.product.PriceTierRepository;
import Repository.product.ProductRepository;
import Util.ExcelHelper;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ProductExcelServiceImpl implements ProductExcelService {
    private static final String[] TITLES = {"Tên sản phẩm", "SKU", "Danh mục", "Hãng sản xuất", "Mã nhà sản xuất",
            "Giá bán", "Số lượng đặt tối thiểu", "Mô tả", "Đang bán"};
    private static final String WARRANTY_TITLE = "Bảo hành (tháng)";
    private static final int COL_NAME = 0;
    private static final int COL_SKU = 1;
    private static final int COL_CATEGORY = 2;
    private static final int COL_MANUFACTURER = 3;
    private static final int COL_PART_NUMBER = 4;
    private static final int COL_PRICE = 5;
    private static final int COL_MIN_ORDER = 6;
    private static final int COL_DESCRIPTION = 7;
    private static final int COL_ACTIVE = 8;
    private static final int COL_WARRANTY = 9;
    private static final BigDecimal MAX_PRICE = InputRules.MAX_MONEY;

    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private PriceTierRepository priceTierRepository;
    @Autowired
    private ExcelHelper excelHelper;

    @Override
    @Transactional(readOnly = true)
    public byte[] buildTemplate() {
        XSSFWorkbook workbook = new XSSFWorkbook();
        List<Category> categories = categoryRepository.findAllSorted();
        Sheet sheet = excelHelper.createSheetWithHeader(workbook, "Sản phẩm", buildTemplateTitles());
        writeExampleRow(sheet, categories);
        writeCategorySheet(workbook, categories);
        return excelHelper.toBytes(workbook);
    }

    private String[] buildTemplateTitles() {
        String[] titles = new String[TITLES.length + 1];
        for (int i = 0; i < TITLES.length; i++) {
            titles[i] = TITLES[i];
        }
        titles[COL_WARRANTY] = WARRANTY_TITLE;
        return titles;
    }

    private void writeExampleRow(Sheet sheet, List<Category> categories) {
        String categoryName = "Bàn phím";
        if (!categories.isEmpty()) {
            categoryName = categories.get(0).getCategory_name();
        }
        Row row = sheet.createRow(1);
        excelHelper.writeTextCell(row, COL_NAME, "Bàn phím cơ ví dụ K1");
        excelHelper.writeTextCell(row, COL_SKU, "VIDU-K1");
        excelHelper.writeTextCell(row, COL_CATEGORY, categoryName);
        excelHelper.writeTextCell(row, COL_MANUFACTURER, "Logitech");
        excelHelper.writeTextCell(row, COL_PART_NUMBER, "920-000001");
        excelHelper.writeNumberCell(row, COL_PRICE, 1500000);
        excelHelper.writeNumberCell(row, COL_MIN_ORDER, 1);
        excelHelper.writeTextCell(row, COL_DESCRIPTION, "Mô tả ngắn của sản phẩm");
        excelHelper.writeTextCell(row, COL_ACTIVE, "Có");
        excelHelper.writeNumberCell(row, COL_WARRANTY, 12);
    }

    private void writeCategorySheet(Workbook workbook, List<Category> categories) {
        String[] titles = {"Tên danh mục"};
        Sheet sheet = excelHelper.createSheetWithHeader(workbook, "Danh mục", titles);
        int rowIndex = 1;
        for (Category category : categories) {
            Row row = sheet.createRow(rowIndex);
            excelHelper.writeTextCell(row, 0, category.getCategory_name());
            rowIndex++;
        }
    }

    @Override
    @Transactional
    public ExcelImportResultDTO importProducts(MultipartFile file) {
        Workbook workbook = excelHelper.openWorkbook(file);
        List<AdminProductRequestDTO> items;
        try {
            List<Row> rows = excelHelper.readDataRows(workbook, TITLES);
            boolean hasWarrantyColumn = hasWarrantyColumn(workbook);
            items = parseAllRows(rows, hasWarrantyColumn);
        } finally {
            excelHelper.closeQuietly(workbook);
        }
        return saveAll(items);
    }

    private boolean hasWarrantyColumn(Workbook workbook) {
        Row header = workbook.getSheetAt(0).getRow(0);
        String title = excelHelper.readText(header, COL_WARRANTY);
        return title.equalsIgnoreCase(WARRANTY_TITLE);
    }

    private List<AdminProductRequestDTO> parseAllRows(List<Row> rows, boolean hasWarrantyColumn) {
        List<Category> categories = categoryRepository.findAll();
        List<ExcelRowErrorDTO> errors = new ArrayList<>();
        List<AdminProductRequestDTO> items = new ArrayList<>();
        Set<String> usedSkus = new HashSet<>();
        for (Row row : rows) {
            List<String> problems = new ArrayList<>();
            AdminProductRequestDTO item = parseRow(row, categories, problems);
            if (hasWarrantyColumn) {
                item.setWarrantyMonths(readWarrantyMonths(row, problems));
            }
            checkDuplicateSku(item.getSku(), usedSkus, problems);
            if (problems.isEmpty()) {
                checkPriceAgainstTiers(item, problems);
            }
            excelHelper.addRowError(errors, row, problems);
            items.add(item);
        }
        excelHelper.throwIfHasErrors(errors);
        return items;
    }

    private AdminProductRequestDTO parseRow(Row row, List<Category> categories, List<String> problems) {
        AdminProductRequestDTO item = new AdminProductRequestDTO();
        item.setName(excelHelper.readRequiredText(row, COL_NAME, "Tên sản phẩm", 255, problems));
        item.setSku(excelHelper.readRequiredText(row, COL_SKU, "SKU", 64, problems));
        item.setManufacturer(excelHelper.readOptionalText(row, COL_MANUFACTURER, "Hãng sản xuất", 100, problems));
        item.setPartNumber(excelHelper.readOptionalText(row, COL_PART_NUMBER, "Mã nhà sản xuất", 100, problems));
        item.setDescription(excelHelper.readOptionalText(row, COL_DESCRIPTION, "Mô tả", 255, problems));
        item.setCategoryId(readCategoryId(row, categories, problems));
        item.setPrice(readPrice(row, problems));
        item.setMinOrderQty(readMinOrderQty(row, problems));
        item.setIsActive(readActive(row, problems));
        return item;
    }

    private Integer readCategoryId(Row row, List<Category> categories, List<String> problems) {
        String categoryName = excelHelper.readText(row, COL_CATEGORY);
        if (categoryName.isEmpty()) {
            problems.add("Thiếu Danh mục");
            return null;
        }
        for (Category category : categories) {
            if (categoryName.equalsIgnoreCase(category.getCategory_name().trim())) {
                return category.getCategory_id();
            }
        }
        problems.add("Không tìm thấy danh mục \"" + categoryName + "\"");
        return null;
    }

    private BigDecimal readPrice(Row row, List<String> problems) {
        String text = excelHelper.readText(row, COL_PRICE);
        if (text.isEmpty()) {
            problems.add("Thiếu Giá bán");
            return null;
        }
        BigDecimal price = excelHelper.parseNumber(text);
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0 || price.compareTo(MAX_PRICE) > 0
                || price.stripTrailingZeros().scale() > 0) {
            problems.add("Giá bán phải là số nguyên từ 1 đến 1 tỷ");
            return null;
        }
        return price;
    }

    private Integer readMinOrderQty(Row row, List<String> problems) {
        String text = excelHelper.readText(row, COL_MIN_ORDER);
        if (text.isEmpty()) {
            return null;
        }
        Integer minOrderQty = excelHelper.parseInteger(text);
        if (minOrderQty == null || minOrderQty < 1 || minOrderQty > InputRules.MAX_SALE_QUANTITY) {
            problems.add("Số lượng đặt tối thiểu phải là số nguyên từ 1 đến 999");
            return null;
        }
        return minOrderQty;
    }

    private Integer readWarrantyMonths(Row row, List<String> problems) {
        String text = excelHelper.readText(row, COL_WARRANTY);
        if (text.isEmpty()) {
            return null;
        }
        Integer months = excelHelper.parseInteger(text);
        if (months == null || months < 0 || months > 120) {
            problems.add("Bảo hành (tháng) phải là số nguyên từ 0 đến 120");
            return null;
        }
        return months;
    }

    private Boolean readActive(Row row, List<String> problems) {
        String text = excelHelper.readText(row, COL_ACTIVE).toLowerCase();
        if (text.isEmpty()) {
            return null;
        }
        if (text.equals("có") || text.equals("co") || text.equals("true") || text.equals("1")) {
            return true;
        }
        if (text.equals("không") || text.equals("khong") || text.equals("false") || text.equals("0")) {
            return false;
        }
        problems.add("Cột Đang bán chỉ nhận Có hoặc Không");
        return null;
    }

    private void checkDuplicateSku(String sku, Set<String> usedSkus, List<String> problems) {
        if (sku == null || sku.isEmpty()) {
            return;
        }
        String key = sku.toLowerCase();
        if (usedSkus.contains(key)) {
            problems.add("SKU " + sku + " bị trùng với dòng khác trong file");
        }
        usedSkus.add(key);
    }

    private void checkPriceAgainstTiers(AdminProductRequestDTO item, List<String> problems) {
        Products existing = productRepository.findBySku(item.getSku());
        if (existing == null) {
            return;
        }
        List<PriceTier> tiers = priceTierRepository.findByProductOrderByMinQtyAsc(existing);
        for (PriceTier tier : tiers) {
            if (tier.getUnitPrice().compareTo(item.getPrice()) >= 0) {
                problems.add("Giá bán mới phải lớn hơn giá theo số lượng đang có của sản phẩm");
                return;
            }
        }
    }

    private ExcelImportResultDTO saveAll(List<AdminProductRequestDTO> items) {
        int created = 0;
        int updated = 0;
        for (AdminProductRequestDTO item : items) {
            Products product = productRepository.findBySku(item.getSku());
            if (product == null) {
                product = createEmptyProduct();
                created++;
            } else {
                updated++;
            }
            applyItem(product, item);
            productRepository.save(product);
        }
        return new ExcelImportResultDTO(created, updated);
    }

    private Products createEmptyProduct() {
        Products product = new Products();
        product.setQuantity(0);
        product.setIs_active(true);
        product.setMin_order_qty(1);
        product.setCreated_at(LocalDateTime.now());
        return product;
    }

    private void applyItem(Products product, AdminProductRequestDTO item) {
        product.setProduct_name(item.getName());
        product.setSku(item.getSku());
        product.setProduct_price(item.getPrice());
        product.setCategory(categoryRepository.FindById(item.getCategoryId()));
        if (item.getManufacturer() != null) {
            product.setManufacturer(item.getManufacturer());
        }
        if (item.getPartNumber() != null) {
            product.setPart_number(item.getPartNumber());
        }
        if (item.getDescription() != null) {
            product.setDescription(item.getDescription());
        }
        if (item.getMinOrderQty() != null) {
            product.setMin_order_qty(item.getMinOrderQty());
        }
        if (item.getIsActive() != null) {
            product.setIs_active(item.getIsActive());
        }
        if (item.getWarrantyMonths() != null) {
            product.setWarrantyMonths(item.getWarrantyMonths());
        }
    }
}
