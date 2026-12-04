package Api;

import Model.Category;
import Model.Products;
import Model.Supplier;
import Model.Users;
import Repository.product.StockReceiptRepository;
import Repository.product.SupplierRepository;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ExcelImportApiTest extends ApiTestBase {
    private static final String XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private static final String[] PRODUCT_TITLES = {"Tên sản phẩm", "SKU", "Danh mục", "Hãng sản xuất",
            "Mã nhà sản xuất", "Giá bán", "Số lượng đặt tối thiểu", "Mô tả", "Đang bán"};
    private static final String[] SUPPLIER_TITLES = {"Tên", "Số điện thoại", "Zalo", "Ghi chú"};
    private static final String[] RECEIPT_TITLES = {"Mã sản phẩm", "Tên sản phẩm", "Số lượng", "Giá nhập"};

    @Autowired
    private SupplierRepository supplierRepository;
    @Autowired
    private StockReceiptRepository stockReceiptRepository;

    private Users admin;
    private Users sale;
    private Category category;
    private Products cpu;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        category = createCategory("CPU", null);
        cpu = createProduct("Ryzen 5", "CPU-001", category, "3000000", 5);
    }

    private byte[] buildXlsx(String[] titles, Object[][] rows) throws Exception {
        Workbook workbook = new XSSFWorkbook();
        Sheet sheet = workbook.createSheet("Data");
        Row header = sheet.createRow(0);
        for (int i = 0; i < titles.length; i++) {
            header.createCell(i).setCellValue(titles[i]);
        }
        for (int r = 0; r < rows.length; r++) {
            Row row = sheet.createRow(r + 1);
            for (int c = 0; c < rows[r].length; c++) {
                Object value = rows[r][c];
                if (value instanceof Number) {
                    row.createCell(c).setCellValue(((Number) value).doubleValue());
                } else if (value != null) {
                    row.createCell(c).setCellValue(value.toString());
                }
            }
        }
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        workbook.write(output);
        workbook.close();
        return output.toByteArray();
    }

    private ResultActions upload(String url, Users user, String fileName, byte[] bytes) throws Exception {
        MockMultipartHttpServletRequestBuilder builder = MockMvcRequestBuilders.multipart(url);
        builder.file(new MockMultipartFile("file", fileName, XLSX_TYPE, bytes));
        builder.cookie(tokenFor(user));
        return mockMvc.perform(builder);
    }

    private Workbook readWorkbook(MvcResult result) throws Exception {
        byte[] bytes = result.getResponse().getContentAsByteArray();
        return new XSSFWorkbook(new ByteArrayInputStream(bytes));
    }

    @Test
    void productTemplateHasCategorySheetAndExampleRow() throws Exception {
        MvcResult result = get("/api/admin/products/import-template", admin)
                .andExpect(status().isOk())
                .andExpect(content().contentType(XLSX_TYPE))
                .andReturn();
        Workbook workbook = readWorkbook(result);
        assertEquals(2, workbook.getNumberOfSheets());
        assertEquals("Tên sản phẩm", workbook.getSheetAt(0).getRow(0).getCell(0).getStringCellValue());
        assertEquals("VIDU-K1", workbook.getSheetAt(0).getRow(1).getCell(1).getStringCellValue());
        assertEquals("CPU", workbook.getSheetAt(1).getRow(1).getCell(0).getStringCellValue());
        workbook.close();
    }

    @Test
    void saleCanDownloadSupplierAndReceiptTemplates() throws Exception {
        get("/api/admin/suppliers/import-template", sale)
                .andExpect(status().isOk())
                .andExpect(content().contentType(XLSX_TYPE));
        MvcResult result = get("/api/admin/stock-receipts/import-template", sale)
                .andExpect(status().isOk())
                .andExpect(content().contentType(XLSX_TYPE))
                .andReturn();
        Workbook workbook = readWorkbook(result);
        Sheet productSheet = workbook.getSheetAt(1);
        assertEquals(cpu.getProduct_id(), (int) productSheet.getRow(1).getCell(0).getNumericCellValue());
        assertEquals("Ryzen 5", productSheet.getRow(1).getCell(1).getStringCellValue());
        workbook.close();
    }

    @Test
    void importProductsCreatesAndUpdatesWithoutTouchingStock() throws Exception {
        Object[][] rows = {
                {"Ryzen 5 moi", "CPU-001", "cpu", "AMD", "100-000001", 3500000, 1, "Mo ta moi", "Có"},
                {"Core i5", "CPU-002", "CPU", "Intel", "BX123", 4000000, null, null, "Không"}
        };
        upload("/api/admin/products/import", admin, "products.xlsx", buildXlsx(PRODUCT_TITLES, rows))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(1))
                .andExpect(jsonPath("$.updated").value(1));

        Products updated = productRepository.findBySku("CPU-001");
        assertEquals("Ryzen 5 moi", updated.getProduct_name());
        assertEquals(0, new BigDecimal("3500000").compareTo(updated.getProduct_price()));
        assertEquals(5, updated.getQuantity());
        Products created = productRepository.findBySku("CPU-002");
        assertEquals(0, created.getQuantity());
        assertEquals(false, created.isIs_active());
        assertEquals(category.getCategory_id(), created.getCategory().getCategory_id());
    }

    @Test
    void importProductsWithOneBadRowSavesNothing() throws Exception {
        Object[][] rows = {
                {"Core i5", "CPU-002", "CPU", "Intel", "BX123", 4000000, 1, null, "Có"},
                {"Core i7", "CPU-003", "Khong co", "Intel", "BX456", -5, 1, null, "Có"}
        };
        upload("/api/admin/products/import", admin, "products.xlsx", buildXlsx(PRODUCT_TITLES, rows))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(25002))
                .andExpect(jsonPath("$.rows.length()").value(1))
                .andExpect(jsonPath("$.rows[0].row").value(3));

        assertEquals(1, productRepository.count());
        assertNull(productRepository.findBySku("CPU-002"));
    }

    @Test
    void saleCannotImportOrDownloadProductTemplate() throws Exception {
        Object[][] rows = {{"Core i5", "CPU-002", "CPU", "Intel", "BX123", 4000000, 1, null, "Có"}};
        upload("/api/admin/products/import", sale, "products.xlsx", buildXlsx(PRODUCT_TITLES, rows))
                .andExpect(status().isForbidden());
        get("/api/admin/products/import-template", sale)
                .andExpect(status().isForbidden());
        assertEquals(1, productRepository.count());
    }

    @Test
    void importRejectsNonXlsxFileAndWrongHeader() throws Exception {
        upload("/api/admin/suppliers/import", sale, "suppliers.csv", "Ten,SDT".getBytes())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(25000));
        String[] wrongTitles = {"Name", "Phone", "Zalo", "Note"};
        Object[][] rows = {{"Cong ty A", "0901", null, null}};
        upload("/api/admin/suppliers/import", sale, "suppliers.xlsx", buildXlsx(wrongTitles, rows))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(25000));
    }

    @Test
    void importSuppliersRejectsBadPhone() throws Exception {
        Object[][] rows = {{"NCC Sai", "abc", null, null}};

        upload("/api/admin/suppliers/import", sale, "suppliers.xlsx", buildXlsx(SUPPLIER_TITLES, rows))
                .andExpect(status().isBadRequest());

        assertEquals(0L, supplierRepository.count());
    }

    @Test
    void importSuppliersCreatesAndUpdatesByName() throws Exception {
        Supplier existing = new Supplier();
        existing.setName("Cong ty A");
        existing.setPhone("0900000001");
        existing.setCreatedAt(LocalDateTime.now());
        supplierRepository.save(existing);

        Object[][] rows = {
                {"  cong ty a ", "0911111111", "zalo-a", null},
                null,
                {"Cong ty B", "0922222222", null, "Giao nhanh"}
        };
        upload("/api/admin/suppliers/import", sale, "suppliers.xlsx", buildXlsxSkippingNull(rows))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.created").value(1))
                .andExpect(jsonPath("$.updated").value(1));

        List<Supplier> suppliers = supplierRepository.findAll();
        assertEquals(2, suppliers.size());
        Supplier updated = supplierRepository.findById(existing.getId()).get();
        assertEquals("0911111111", updated.getPhone());
        assertEquals("zalo-a", updated.getZalo());
    }

    private byte[] buildXlsxSkippingNull(Object[][] rows) throws Exception {
        Object[][] copy = new Object[rows.length][];
        for (int i = 0; i < rows.length; i++) {
            if (rows[i] == null) {
                copy[i] = new Object[0];
            } else {
                copy[i] = rows[i];
            }
        }
        return buildXlsx(SUPPLIER_TITLES, copy);
    }

    @Test
    void importSuppliersWithBadRowSavesNothing() throws Exception {
        Object[][] rows = {
                {"Cong ty B", "0922222222", null, null},
                {null, "0933333333", null, "Thieu ten"}
        };
        upload("/api/admin/suppliers/import", admin, "suppliers.xlsx", buildXlsx(SUPPLIER_TITLES, rows))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(25002))
                .andExpect(jsonPath("$.rows[0].row").value(3));
        assertEquals(0, supplierRepository.count());
    }

    @Test
    void receiptImportLinesReturnsLinesWithoutSaving() throws Exception {
        Object[][] rows = {
                {cpu.getProduct_id(), null, 3, 2500000},
                {null, "ryzen 5", 2, 2400000}
        };
        upload("/api/admin/stock-receipts/import-lines", sale, "lines.xlsx", buildXlsx(RECEIPT_TITLES, rows))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].productId").value(cpu.getProduct_id()))
                .andExpect(jsonPath("$[0].productName").value("Ryzen 5"))
                .andExpect(jsonPath("$[0].quantity").value(3))
                .andExpect(jsonPath("$[0].unitCost").value(2500000))
                .andExpect(jsonPath("$[1].productId").value(cpu.getProduct_id()))
                .andExpect(jsonPath("$[1].quantity").value(2));

        assertEquals(0, stockReceiptRepository.count());
        assertEquals(5, stockOf(cpu));
    }

    @Test
    void receiptImportLinesReportsUnknownProductAndBadQuantity() throws Exception {
        Object[][] rows = {
                {999, null, 3, 100},
                {cpu.getProduct_id(), null, 0, 100}
        };
        upload("/api/admin/stock-receipts/import-lines", admin, "lines.xlsx", buildXlsx(RECEIPT_TITLES, rows))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(25002))
                .andExpect(jsonPath("$.rows.length()").value(2))
                .andExpect(jsonPath("$.rows[0].row").value(2))
                .andExpect(jsonPath("$.rows[1].row").value(3));
    }
}
