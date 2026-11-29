package Api;

import DTO.ReceiptLineInput;
import Interface.StockReceiptService;
import Model.Category;
import Model.Order;
import Model.Products;
import Model.StockMovement;
import Model.StockReceipt;
import Model.Users;
import Repository.product.StockMovementRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class StockReceiptApiTest extends ApiTestBase {

    @Autowired
    private StockMovementRepository stockMovementRepository;
    @Autowired
    private StockReceiptService stockReceiptService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Users admin;
    private Users sale;
    private Users tech;
    private Category category;
    private Products cpu;
    private Products ram;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        tech = createUser("tech@test.com", Users.Role.TECHNICIAN);
        category = createCategory("CPU", null);
        cpu = createProduct("Ryzen 5", "CPU-001", category, "3000000", 5);
        ram = createProduct("RAM 16GB", "RAM-001", category, "1000000", 2);
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private int createSupplier(Users user, String name) throws Exception {
        String json = "{\"name\":\"" + name + "\",\"phone\":\"0901111222\",\"zalo\":\"zalo-" + name
                + "\",\"note\":\"Giao nhanh\"}";
        MvcResult result = post("/api/admin/suppliers", user, json)
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(result).get("id").asInt();
    }

    private String productLine(Products product, int quantity, String purchasePrice) {
        return "{\"productId\":" + product.getProduct_id() + ",\"quantity\":" + quantity
                + ",\"purchasePrice\":" + purchasePrice + "}";
    }

    private int createDraftReceipt(Users user, String linesJson) throws Exception {
        String json = "{\"note\":\"Nhap hang\",\"lines\":[" + linesJson + "]}";
        MvcResult result = post("/api/admin/stock-receipts", user, json)
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(result).get("id").asInt();
    }

    private List<StockMovement> movementsOf(Products product) {
        return stockMovementRepository.findAllOfProduct(product.getProduct_id());
    }

    @Test
    void completeReceiptIncreasesStockAndWritesMovements() throws Exception {
        int supplierId = createSupplier(sale, "NCC A");
        String json = "{\"supplierId\":" + supplierId + ",\"note\":\"Nhap\",\"lines\":["
                + productLine(cpu, 3, "2500000") + "," + productLine(ram, 4, "800000") + "]}";
        MvcResult created = post("/api/admin/stock-receipts", sale, json)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.supplierName").value("NCC A"))
                .andExpect(jsonPath("$.lines.length()").value(2))
                .andReturn();
        JsonNode body = readJson(created);
        int receiptId = body.get("id").asInt();
        String expectedPrefix = "PN" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd")) + "-";
        assertEquals(expectedPrefix + "0001", body.get("receiptCode").asText());
        assertEquals(0, new BigDecimal("10700000").compareTo(new BigDecimal(body.get("totalCost").asText())));
        assertEquals(5, stockOf(cpu));

        post("/api/admin/stock-receipts/" + receiptId + "/complete", sale, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        assertEquals(8, stockOf(cpu));
        assertEquals(6, stockOf(ram));
        List<StockMovement> cpuMovements = movementsOf(cpu);
        assertEquals(1, cpuMovements.size());
        assertEquals(StockMovement.Type.RECEIPT, cpuMovements.get(0).getType());
        assertEquals(3, cpuMovements.get(0).getQuantityChange());
        assertEquals(8, cpuMovements.get(0).getQuantityAfter());
        assertEquals("RECEIPT", cpuMovements.get(0).getRefType());
        assertEquals(receiptId, cpuMovements.get(0).getRefId());
        assertEquals(1, movementsOf(ram).size());

        post("/api/admin/stock-receipts/" + receiptId + "/complete", sale, null)
                .andExpect(status().isBadRequest());
        assertEquals(8, stockOf(cpu));

        int secondId = createDraftReceipt(admin, productLine(cpu, 1, "2500000"));
        get("/api/admin/stock-receipts/" + secondId, admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.receiptCode").value(expectedPrefix + "0002"));

        get("/api/admin/stock-receipts?status=COMPLETED", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(receiptId));
        get("/api/admin/stock-receipts?supplierId=" + supplierId, sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/stock-receipts", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.items[0].id").value(secondId));
    }

    @Test
    void newProductLineCreatesHiddenProduct() throws Exception {
        String newLine = "{\"newProductName\":\"Card GT 9999\",\"newProductSku\":\"VGA-NEW-1\",\"newProductCategoryId\":"
                + category.getCategory_id() + ",\"plannedSalePrice\":9000000,\"quantity\":2,\"purchasePrice\":7000000}";
        int receiptId = createDraftReceipt(sale, newLine);
        long productsBefore = productRepository.count();

        MvcResult completed = post("/api/admin/stock-receipts/" + receiptId + "/complete", sale, null)
                .andExpect(status().isOk())
                .andReturn();

        assertEquals(productsBefore + 1, productRepository.count());
        int newProductId = readJson(completed).get("lines").get(0).get("productId").asInt();
        Products created = productRepository.findById(newProductId).get();
        assertEquals("Card GT 9999", created.getProduct_name());
        assertEquals("VGA-NEW-1", created.getSku());
        assertFalse(created.isIs_active());
        assertEquals(2, created.getQuantity());
        assertEquals(0, new BigDecimal("9000000").compareTo(created.getProduct_price()));
        assertEquals(category.getCategory_id(), created.getCategory().getCategory_id());
        List<StockMovement> movements = movementsOf(created);
        assertEquals(1, movements.size());
        assertEquals(StockMovement.Type.RECEIPT, movements.get(0).getType());
        assertEquals(2, movements.get(0).getQuantityChange());
    }

    @Test
    void cannotEditCompletedReceipt() throws Exception {
        int receiptId = createDraftReceipt(sale, productLine(cpu, 1, "2500000"));
        String update = "{\"note\":\"Sua lai\",\"lines\":[" + productLine(cpu, 2, "2400000") + "]}";
        patch("/api/admin/stock-receipts/" + receiptId, sale, update)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.note").value("Sua lai"))
                .andExpect(jsonPath("$.lines.length()").value(1))
                .andExpect(jsonPath("$.lines[0].quantity").value(2));

        post("/api/admin/stock-receipts/" + receiptId + "/complete", sale, null).andExpect(status().isOk());
        assertEquals(7, stockOf(cpu));

        String again = "{\"note\":\"Sua nua\",\"lines\":[" + productLine(cpu, 9, "2400000") + "]}";
        patch("/api/admin/stock-receipts/" + receiptId, admin, again)
                .andExpect(status().isBadRequest());
        get("/api/admin/stock-receipts/" + receiptId, admin)
                .andExpect(jsonPath("$.note").value("Sua lai"))
                .andExpect(jsonPath("$.lines[0].quantity").value(2));
        assertEquals(7, stockOf(cpu));
    }

    @Test
    void saleCannotCancelCompletedReceipt() throws Exception {
        int draftId = createDraftReceipt(sale, productLine(cpu, 1, "2500000"));
        post("/api/admin/stock-receipts/" + draftId + "/cancel", sale, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
        post("/api/admin/stock-receipts/" + draftId + "/complete", sale, null)
                .andExpect(status().isBadRequest());

        int receiptId = createDraftReceipt(sale, productLine(cpu, 3, "2500000"));
        post("/api/admin/stock-receipts/" + receiptId + "/complete", sale, null).andExpect(status().isOk());
        assertEquals(8, stockOf(cpu));

        post("/api/admin/stock-receipts/" + receiptId + "/cancel", sale, null)
                .andExpect(status().isForbidden());
        assertEquals(8, stockOf(cpu));

        post("/api/admin/stock-receipts/" + receiptId + "/cancel", admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
        assertEquals(5, stockOf(cpu));
        List<StockMovement> movements = movementsOf(cpu);
        assertEquals(2, movements.size());
        assertEquals(StockMovement.Type.RECEIPT_CANCEL, movements.get(0).getType());
        assertEquals(-3, movements.get(0).getQuantityChange());
        assertEquals(5, movements.get(0).getQuantityAfter());
        assertEquals(receiptId, movements.get(0).getRefId());
    }

    @Test
    void cancelCompletedFailsWhenStockInsufficient() throws Exception {
        int receiptId = createDraftReceipt(admin,
                productLine(cpu, 3, "2500000") + "," + productLine(ram, 4, "800000"));
        post("/api/admin/stock-receipts/" + receiptId + "/complete", admin, null).andExpect(status().isOk());
        assertEquals(8, stockOf(cpu));
        assertEquals(6, stockOf(ram));

        jdbcTemplate.update("update products set quantity = 1 where product_id = ?", ram.getProduct_id());

        post("/api/admin/stock-receipts/" + receiptId + "/cancel", admin, null)
                .andExpect(status().isBadRequest());
        assertEquals(8, stockOf(cpu));
        assertEquals(1, stockOf(ram));
        assertEquals(1, movementsOf(cpu).size());
        get("/api/admin/stock-receipts/" + receiptId, admin)
                .andExpect(jsonPath("$.status").value("COMPLETED"));
    }

    @Test
    void supplierCrud() throws Exception {
        int supplierId = createSupplier(sale, "NCC Mot");
        createSupplier(admin, "An Phat");

        get("/api/admin/suppliers", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("An Phat"))
                .andExpect(jsonPath("$[1].name").value("NCC Mot"))
                .andExpect(jsonPath("$[1].phone").value("0901111222"))
                .andExpect(jsonPath("$[1].zalo").value("zalo-NCC Mot"))
                .andExpect(jsonPath("$[1].note").value("Giao nhanh"))
                .andExpect(jsonPath("$[1].isActive").value(true));

        patch("/api/admin/suppliers/" + supplierId, sale, "{\"phone\":\"0988888888\",\"isActive\":false}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("NCC Mot"))
                .andExpect(jsonPath("$.phone").value("0988888888"))
                .andExpect(jsonPath("$.isActive").value(false));

        get("/api/admin/suppliers/" + supplierId, admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value("0988888888"));
        get("/api/admin/suppliers?activeOnly=true", admin)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("An Phat"));
        get("/api/admin/suppliers?keyword=mot", admin)
                .andExpect(jsonPath("$.length()").value(1));

        post("/api/admin/suppliers", sale, "{\"name\":\"  \"}").andExpect(status().isBadRequest());
        patch("/api/admin/suppliers/" + supplierId, sale, "{\"name\":\"\"}").andExpect(status().isBadRequest());
        get("/api/admin/suppliers/9999", sale).andExpect(status().isNotFound());

        get("/api/admin/suppliers", tech).andExpect(status().isForbidden());
        post("/api/admin/suppliers", tech, "{\"name\":\"X\"}").andExpect(status().isForbidden());
    }

    @Test
    void technicianCannotAccessStockReceipts() throws Exception {
        int receiptId = createDraftReceipt(sale, productLine(cpu, 1, "2500000"));
        get("/api/admin/stock-receipts", tech).andExpect(status().isForbidden());
        get("/api/admin/stock-receipts/" + receiptId, tech).andExpect(status().isForbidden());
        post("/api/admin/stock-receipts", tech, "{\"lines\":[" + productLine(cpu, 1, "1") + "]}")
                .andExpect(status().isForbidden());
        post("/api/admin/stock-receipts/" + receiptId + "/complete", tech, null).andExpect(status().isForbidden());
        post("/api/admin/stock-receipts/" + receiptId + "/cancel", tech, null).andExpect(status().isForbidden());
    }

    @Test
    void invalidReceiptLinesAreRejected() throws Exception {
        post("/api/admin/stock-receipts", sale, "{\"lines\":[]}").andExpect(status().isBadRequest());
        post("/api/admin/stock-receipts", sale, "{\"lines\":[" + productLine(cpu, 0, "1000") + "]}")
                .andExpect(status().isBadRequest());
        post("/api/admin/stock-receipts", sale, "{\"lines\":[" + productLine(cpu, 1, "-1") + "]}")
                .andExpect(status().isBadRequest());
        post("/api/admin/stock-receipts", sale, "{\"lines\":[{\"quantity\":1,\"purchasePrice\":1}]}")
                .andExpect(status().isBadRequest());
        post("/api/admin/stock-receipts", sale, "{\"lines\":[{\"productId\":9999,\"quantity\":1,\"purchasePrice\":1}]}")
                .andExpect(status().isNotFound());
        post("/api/admin/stock-receipts", sale, "{\"lines\":[{\"newProductName\":\"X\",\"newProductSku\":\"CPU-001\","
                + "\"quantity\":1,\"purchasePrice\":1}]}")
                .andExpect(status().isConflict());
        get("/api/admin/stock-receipts/9999", sale).andExpect(status().isNotFound());
    }

    @Test
    void createCompletedForOrderArrivalStocksProductLinesOnly() {
        Users member = createMember("member@test.com");
        Order order = createOrderWithStatus(member, cpu, 1, Order.Status.WAITING_STOCK);

        List<ReceiptLineInput> lines = new ArrayList<>();
        ReceiptLineInput stockLine = new ReceiptLineInput();
        stockLine.setProduct(cpu);
        stockLine.setName("Ryzen 5");
        stockLine.setQuantity(2);
        stockLine.setPurchasePrice(new BigDecimal("2500000"));
        lines.add(stockLine);
        ReceiptLineInput customLine = new ReceiptLineInput();
        customLine.setName("Tan nhiet custom");
        customLine.setQuantity(1);
        customLine.setPurchasePrice(new BigDecimal("500000"));
        lines.add(customLine);

        StockReceipt receipt = stockReceiptService.createCompletedForOrderArrival(order, lines, "sale@test.com");

        assertNotNull(receipt);
        assertEquals(StockReceipt.Status.COMPLETED, receipt.getStatus());
        assertEquals(order.getOrder_id(), receipt.getOrder().getOrder_id());
        assertTrue(receipt.getReceiptCode().startsWith("PN"));
        assertNotNull(receipt.getCompletedAt());
        assertEquals(0, new BigDecimal("5500000").compareTo(receipt.getTotalCost()));
        assertEquals(7, stockOf(cpu));
        List<StockMovement> movements = movementsOf(cpu);
        assertEquals(1, movements.size());
        assertEquals(StockMovement.Type.RECEIPT, movements.get(0).getType());
        assertEquals(receipt.getId(), movements.get(0).getRefId());
        assertEquals(1, stockMovementRepository.count());
    }
}
