package Services.product;

import Exceptions.ErrorCode;
import Exceptions.AppException;
import Util.InputRules;
import DTO.ExcelRowErrorDTO;
import DTO.ReceiptImportLineDTO;
import Interface.ReceiptExcelService;
import Model.Products;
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
import java.util.ArrayList;
import java.util.List;

@Service
public class ReceiptExcelServiceImpl implements ReceiptExcelService {
    private static final String[] TITLES = {"Mã sản phẩm", "Tên sản phẩm", "Số lượng", "Giá nhập"};
    private static final int COL_PRODUCT_ID = 0;
    private static final int COL_PRODUCT_NAME = 1;
    private static final int COL_QUANTITY = 2;
    private static final int COL_UNIT_COST = 3;

    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private ExcelHelper excelHelper;

    @Override
    @Transactional(readOnly = true)
    public byte[] buildTemplate() {
        List<Products> products = productRepository.findAll();
        XSSFWorkbook workbook = new XSSFWorkbook();
        Sheet sheet = excelHelper.createSheetWithHeader(workbook, "Dòng phiếu nhập", TITLES);
        writeExampleRow(sheet, products);
        writeProductSheet(workbook, products);
        return excelHelper.toBytes(workbook);
    }

    private void writeExampleRow(Sheet sheet, List<Products> products) {
        Row row = sheet.createRow(1);
        if (products.isEmpty()) {
            excelHelper.writeTextCell(row, COL_PRODUCT_NAME, "Tên sản phẩm ví dụ");
        } else {
            Products first = products.get(0);
            excelHelper.writeNumberCell(row, COL_PRODUCT_ID, first.getProduct_id());
            excelHelper.writeTextCell(row, COL_PRODUCT_NAME, first.getProduct_name());
        }
        excelHelper.writeNumberCell(row, COL_QUANTITY, 10);
        excelHelper.writeNumberCell(row, COL_UNIT_COST, 1000000);
    }

    private void writeProductSheet(Workbook workbook, List<Products> products) {
        String[] titles = {"Mã sản phẩm", "Tên sản phẩm", "SKU"};
        Sheet sheet = excelHelper.createSheetWithHeader(workbook, "Danh sách sản phẩm", titles);
        int rowIndex = 1;
        for (Products product : products) {
            Row row = sheet.createRow(rowIndex);
            excelHelper.writeNumberCell(row, 0, product.getProduct_id());
            excelHelper.writeTextCell(row, 1, product.getProduct_name());
            excelHelper.writeTextCell(row, 2, product.getSku());
            rowIndex++;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReceiptImportLineDTO> parseLines(MultipartFile file) {
        Workbook workbook = excelHelper.openWorkbook(file);
        try {
            List<Row> rows = excelHelper.readDataRows(workbook, TITLES);
            return parseAllRows(rows);
        } finally {
            excelHelper.closeQuietly(workbook);
        }
    }

    private List<ReceiptImportLineDTO> parseAllRows(List<Row> rows) {
        List<Products> products = productRepository.findAll();
        List<ExcelRowErrorDTO> errors = new ArrayList<>();
        List<ReceiptImportLineDTO> lines = new ArrayList<>();
        for (Row row : rows) {
            List<String> problems = new ArrayList<>();
            ReceiptImportLineDTO line = new ReceiptImportLineDTO();
            Products product = readProduct(row, products, problems);
            if (product != null) {
                line.setProductId(product.getProduct_id());
                line.setProductName(product.getProduct_name());
            }
            line.setQuantity(readQuantity(row, problems));
            line.setUnitCost(readUnitCost(row, problems));
            excelHelper.addRowError(errors, row, problems);
            lines.add(line);
        }
        excelHelper.throwIfHasErrors(errors);
        if (lines.size() > InputRules.MAX_LINES) {
            throw new AppException(ErrorCode.INPUT_INVALID, "Một phiếu nhập tối đa " + InputRules.MAX_LINES + " dòng");
        }
        return lines;
    }

    private Products readProduct(Row row, List<Products> products, List<String> problems) {
        String idText = excelHelper.readText(row, COL_PRODUCT_ID);
        String name = excelHelper.readText(row, COL_PRODUCT_NAME);
        if (!idText.isEmpty()) {
            return findProductById(idText, products, problems);
        }
        if (!name.isEmpty()) {
            return findProductByName(name, products, problems);
        }
        problems.add("Phải nhập Mã sản phẩm hoặc Tên sản phẩm");
        return null;
    }

    private Products findProductById(String idText, List<Products> products, List<String> problems) {
        Integer productId = excelHelper.parseInteger(idText);
        if (productId != null) {
            for (Products product : products) {
                if (product.getProduct_id() == productId) {
                    return product;
                }
            }
        }
        problems.add("Không tìm thấy sản phẩm có mã " + idText);
        return null;
    }

    private Products findProductByName(String name, List<Products> products, List<String> problems) {
        Products found = null;
        int matchCount = 0;
        for (Products product : products) {
            if (product.getProduct_name() != null && name.equalsIgnoreCase(product.getProduct_name().trim())) {
                found = product;
                matchCount++;
            }
        }
        if (matchCount == 0) {
            problems.add("Không tìm thấy sản phẩm tên \"" + name + "\"");
            return null;
        }
        if (matchCount > 1) {
            problems.add("Có nhiều sản phẩm tên \"" + name + "\", hãy nhập Mã sản phẩm");
            return null;
        }
        return found;
    }

    private int readQuantity(Row row, List<String> problems) {
        String text = excelHelper.readText(row, COL_QUANTITY);
        Integer quantity = excelHelper.parseInteger(text);
        if (quantity == null || quantity < 1 || quantity > InputRules.MAX_RECEIPT_QUANTITY) {
            problems.add("Số lượng phải là số nguyên từ 1 đến 10000");
            return 0;
        }
        return quantity;
    }

    private BigDecimal readUnitCost(Row row, List<String> problems) {
        String text = excelHelper.readText(row, COL_UNIT_COST);
        if (text.isEmpty()) {
            problems.add("Thiếu Giá nhập");
            return null;
        }
        BigDecimal unitCost = excelHelper.parseNumber(text);
        if (unitCost == null || unitCost.compareTo(BigDecimal.ZERO) < 0 || unitCost.compareTo(InputRules.MAX_MONEY) > 0
                || unitCost.stripTrailingZeros().scale() > 0) {
            problems.add("Giá nhập phải là số nguyên từ 0 đến 1 tỷ");
            return null;
        }
        return unitCost;
    }
}
