package Api;

import Model.Category;
import Model.Order;
import Model.OrderDetail;
import Model.OrderStatusHistory;
import Model.Products;
import Model.StockMovement;
import Model.Supplier;
import Model.Users;
import Repository.product.OrderStatusHistoryRepository;
import Repository.product.StockMovementRepository;
import Repository.product.SupplierRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class WarrantyApiTest extends ApiTestBase {
    private static final String XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private static final String[] OLD_PRODUCT_TITLES = {"Tên sản phẩm", "SKU", "Danh mục", "Hãng sản xuất",
            "Mã nhà sản xuất", "Giá bán", "Số lượng đặt tối thiểu", "Mô tả", "Đang bán"};
    private static final String[] NEW_PRODUCT_TITLES = {"Tên sản phẩm", "SKU", "Danh mục", "Hãng sản xuất",
            "Mã nhà sản xuất", "Giá bán", "Số lượng đặt tối thiểu", "Mô tả", "Đang bán", "Bảo hành (tháng)"};

    @Autowired
    private OrderStatusHistoryRepository orderStatusHistoryRepository;
    @Autowired
    private StockMovementRepository stockMovementRepository;
    @Autowired
    private SupplierRepository supplierRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private Users admin;
    private Users sale;
    private Users technician;
    private Users member;
    private Users otherMember;
    private Category category;
    private Products cpu;
    private Products cable;

    @BeforeEach
    void setUpData() {
        admin = createAdmin("admin@test.com");
        sale = createUser("sale@test.com", Users.Role.SALE);
        technician = createUser("tech@test.com", Users.Role.TECHNICIAN);
        member = createMember("member@test.com");
        otherMember = createMember("other@test.com");
        category = createCategory("CPU", null);
        cpu = createProduct("Ryzen 5 7600", "CPU-001", category, "4790000", 5);
        cpu.setWarrantyMonths(36);
        cpu = productRepository.save(cpu);
        cable = createProduct("Cap SATA", "CAB-001", category, "50000", 10);
    }

    private Order createDeliveredOrder(Users owner, Products product, LocalDateTime deliveredAt) {
        Order order = createOrderWithStatus(owner, product, 1, Order.Status.DELIVERED);
        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setFromStatus(Order.Status.SHIPPING);
        history.setToStatus(Order.Status.DELIVERED);
        history.setChangedBy("admin");
        history.setChangedAt(deliveredAt);
        orderStatusHistoryRepository.save(history);
        return order;
    }

    private int firstDetailId(Order order) {
        List<OrderDetail> details = orderDetailRepository.findAll();
        for (OrderDetail detail : details) {
            if (detail.getOrder().getOrder_id() == order.getOrder_id()) {
                return detail.getOrderDetail_id();
            }
        }
        return 0;
    }

    private String ticketJson(int orderDetailId) {
        return "{\"orderDetailId\":" + orderDetailId + ",\"serialNumber\":\"SN123\","
                + "\"issueDescription\":\"Khong len nguon\",\"accessories\":\"Hop\",\"physicalCondition\":\"Tray nhe\"}";
    }

    private int createTicket(Users actor, String json) throws Exception {
        MvcResult result = post("/api/admin/warranties", actor, json)
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        return node.get("id").asInt();
    }

    private ResultActions moveTo(int ticketId, Users actor, String json) throws Exception {
        return post("/api/admin/warranties/" + ticketId + "/status", actor, json);
    }

    private String format(LocalDateTime time) {
        return time.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
    }

    @Test
    void lookupComputesWarrantyDatesFromDeliveredTime() throws Exception {
        LocalDateTime deliveredAt = LocalDateTime.now().minusMonths(6).withNano(0);
        Order order = createDeliveredOrder(member, cpu, deliveredAt);
        LocalDateTime oldDeliveredAt = LocalDateTime.now().minusMonths(40).withNano(0);
        createDeliveredOrder(member, cpu, oldDeliveredAt);
        createOrderWithStatus(member, cpu, 1, Order.Status.SHIPPING);

        get("/api/admin/warranties/lookup?keyword=" + order.getOrderCode(), sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].orderCode").value(order.getOrderCode()))
                .andExpect(jsonPath("$[0].productId").value(cpu.getProduct_id()))
                .andExpect(jsonPath("$[0].warrantyMonths").value(36))
                .andExpect(jsonPath("$[0].soldAt").value(format(deliveredAt)))
                .andExpect(jsonPath("$[0].warrantyUntil").value(format(deliveredAt.plusMonths(36))))
                .andExpect(jsonPath("$[0].inWarranty").value(true))
                .andExpect(jsonPath("$[0].customerPhone").value("0901234567"));

        get("/api/admin/warranties/lookup?keyword=0901 234 567", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].inWarranty").value(false))
                .andExpect(jsonPath("$[1].inWarranty").value(true));

        get("/api/admin/warranties/lookup?keyword=", admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(28001));
    }

    @Test
    void lookupFallsBackToOrderCreatedAtWithoutHistory() throws Exception {
        Order order = createOrderWithStatus(member, cpu, 1, Order.Status.DELIVERED);
        LocalDateTime createdAt = LocalDateTime.now().minusMonths(2).withNano(0);
        order.setCreatedAt(createdAt);
        orderRepository.save(order);

        get("/api/admin/warranties/lookup?keyword=" + order.getOrderCode(), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].soldAt").value(format(createdAt)))
                .andExpect(jsonPath("$[0].warrantyUntil").value(format(createdAt.plusMonths(36))));
    }

    @Test
    void createTicketBuildsCodeAndCopiesOrderInfo() throws Exception {
        Order order = createDeliveredOrder(member, cpu, LocalDateTime.now().minusMonths(1));
        int detailId = firstDetailId(order);

        post("/api/admin/warranties", sale, ticketJson(detailId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(matchesPattern("^BH\\d{9}$")))
                .andExpect(jsonPath("$.code").value(endsWith("001")))
                .andExpect(jsonPath("$.status").value("RECEIVED"))
                .andExpect(jsonPath("$.orderId").value(order.getOrder_id()))
                .andExpect(jsonPath("$.productId").value(cpu.getProduct_id()))
                .andExpect(jsonPath("$.productName").value("Ryzen 5 7600"))
                .andExpect(jsonPath("$.customerName").value("Nguoi Nhan"))
                .andExpect(jsonPath("$.customerPhone").value("0901234567"))
                .andExpect(jsonPath("$.inWarranty").value(true))
                .andExpect(jsonPath("$.warrantyOverridden").value(false))
                .andExpect(jsonPath("$.history.length()").value(1))
                .andExpect(jsonPath("$.history[0].toStatus").value("RECEIVED"));

        post("/api/admin/warranties", sale, ticketJson(detailId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(endsWith("002")));

        String manualJson = "{\"productName\":\"Laptop cu\",\"customerName\":\"Khach le\","
                + "\"customerPhone\":\"0912 345 678\",\"issueDescription\":\"Man hinh soc\"}";
        post("/api/admin/warranties", sale, manualJson)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerPhone").value("0912345678"))
                .andExpect(jsonPath("$.orderId").doesNotExist())
                .andExpect(jsonPath("$.inWarranty").value(false));

        post("/api/admin/warranties", sale, "{\"productName\":\"Laptop cu\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(28002));
    }

    @Test
    void createTicketOverrideNeedsReasonAndOrderMustBeDelivered() throws Exception {
        Order order = createDeliveredOrder(member, cpu, LocalDateTime.now().minusMonths(1));
        int detailId = firstDetailId(order);
        String json = "{\"orderDetailId\":" + detailId + ",\"issueDescription\":\"Loi\",\"inWarranty\":false}";
        post("/api/admin/warranties", sale, json)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(28004));

        String withReason = "{\"orderDetailId\":" + detailId + ",\"issueDescription\":\"Loi\",\"inWarranty\":false,"
                + "\"overrideReason\":\"Chay no do nguon ngoai\"}";
        post("/api/admin/warranties", sale, withReason)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.inWarranty").value(false))
                .andExpect(jsonPath("$.warrantyOverridden").value(true))
                .andExpect(jsonPath("$.overrideReason").value("Chay no do nguon ngoai"));

        Order shipping = createOrderWithStatus(member, cpu, 1, Order.Status.SHIPPING);
        post("/api/admin/warranties", sale, ticketJson(firstDetailId(shipping)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(28003));
    }

    @Test
    void statusFlowRunsAndRejectsInvalidTransition() throws Exception {
        Order order = createDeliveredOrder(member, cpu, LocalDateTime.now().minusMonths(1));
        int ticketId = createTicket(sale, ticketJson(firstDetailId(order)));
        Supplier supplier = new Supplier();
        supplier.setName("NPP Hang");
        supplier = supplierRepository.save(supplier);

        moveTo(ticketId, sale, "{\"status\":\"DONE\",\"resolution\":\"REPAIRED\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(28005));
        moveTo(ticketId, sale, "{\"status\":\"CHECKING\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CHECKING"));
        moveTo(ticketId, sale, "{\"status\":\"SENT_TO_VENDOR\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(28009));
        String past = LocalDate.now().minusDays(2).toString();
        moveTo(ticketId, sale, "{\"status\":\"SENT_TO_VENDOR\",\"supplierId\":" + supplier.getId()
                + ",\"expectedReturnDate\":\"" + past + "\",\"note\":\"Gui hang\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplierName").value("NPP Hang"))
                .andExpect(jsonPath("$.overdue").value(true));
        get("/api/admin/warranties?status=SENT_TO_VENDOR", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].overdue").value(true))
                .andExpect(jsonPath("$.statusCounts.SENT_TO_VENDOR").value(1))
                .andExpect(jsonPath("$.statusCounts.RECEIVED").value(0));
        moveTo(ticketId, sale, "{\"status\":\"DONE\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(28008));
        moveTo(ticketId, sale, "{\"status\":\"DONE\",\"resolution\":\"REPLACED_FROM_VENDOR\",\"note\":\"Hang doi moi\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resolution").value("REPLACED_FROM_VENDOR"))
                .andExpect(jsonPath("$.overdue").value(false));
        moveTo(ticketId, sale, "{\"status\":\"RETURNED\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.returnedAt").exists())
                .andExpect(jsonPath("$.history.length()").value(5));
        moveTo(ticketId, sale, "{\"status\":\"CHECKING\"}")
                .andExpect(status().isConflict());
    }

    @Test
    void rejectNeedsReasonAndRefundNeedsAmount() throws Exception {
        int rejectId = createTicket(sale, "{\"productName\":\"Chuot\",\"customerName\":\"Khach\","
                + "\"customerPhone\":\"0912345678\",\"issueDescription\":\"Liet nut\"}");
        moveTo(rejectId, sale, "{\"status\":\"REJECTED\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(28007));
        moveTo(rejectId, sale, "{\"status\":\"REJECTED\",\"note\":\"Roi vo\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rejectReason").value("Roi vo"));

        Order order = createDeliveredOrder(member, cpu, LocalDateTime.now().minusMonths(1));
        order.setPaymentStatus(Order.PaymentStatus.PAID);
        orderRepository.save(order);
        int refundId = createTicket(sale, ticketJson(firstDetailId(order)));
        moveTo(refundId, sale, "{\"status\":\"CHECKING\"}").andExpect(status().isOk());
        moveTo(refundId, sale, "{\"status\":\"DONE\",\"resolution\":\"REFUNDED\"}")
                .andExpect(status().isBadRequest());
        moveTo(refundId, sale, "{\"status\":\"DONE\",\"resolution\":\"REFUNDED\",\"refundAmount\":4790000,\"refundMethod\":\"BANK_TRANSFER\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refundAmount").value(4790000));
    }

    @Test
    void replacedFromStockWritesLedgerMovementAndDecreasesStock() throws Exception {
        Order order = createDeliveredOrder(member, cpu, LocalDateTime.now().minusMonths(1));
        int ticketId = createTicket(sale, ticketJson(firstDetailId(order)));
        moveTo(ticketId, sale, "{\"status\":\"CHECKING\"}").andExpect(status().isOk());
        int stockBefore = stockOf(cpu);

        moveTo(ticketId, sale, "{\"status\":\"DONE\",\"resolution\":\"REPLACED_FROM_STOCK\",\"note\":\"Doi moi\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resolution").value("REPLACED_FROM_STOCK"));

        assertEquals(stockBefore - 1, stockOf(cpu));
        List<StockMovement> movements = stockMovementRepository.findAllOfProduct(cpu.getProduct_id());
        StockMovement latest = movements.get(0);
        assertEquals(StockMovement.Type.WARRANTY_REPLACE, latest.getType());
        assertEquals(-1, latest.getQuantityChange());
        assertEquals("WARRANTY", latest.getRefType());
        assertEquals(ticketId, (int) latest.getRefId());
    }

    @Test
    void replacedFromStockFailsWhenOutOfStock() throws Exception {
        Order order = createDeliveredOrder(member, cpu, LocalDateTime.now().minusMonths(1));
        int ticketId = createTicket(sale, ticketJson(firstDetailId(order)));
        moveTo(ticketId, sale, "{\"status\":\"CHECKING\"}").andExpect(status().isOk());
        cpu = productRepository.findById(cpu.getProduct_id()).get();
        cpu.setQuantity(0);
        productRepository.save(cpu);

        moveTo(ticketId, sale, "{\"status\":\"DONE\",\"resolution\":\"REPLACED_FROM_STOCK\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(28010));
        get("/api/admin/warranties/" + ticketId, admin)
                .andExpect(jsonPath("$.status").value("CHECKING"));
    }

    @Test
    void technicianHasLimitedActions() throws Exception {
        Order order = createDeliveredOrder(member, cpu, LocalDateTime.now().minusMonths(1));
        int detailId = firstDetailId(order);
        post("/api/admin/warranties", technician, ticketJson(detailId))
                .andExpect(status().isForbidden());
        get("/api/admin/warranties/lookup?keyword=" + order.getOrderCode(), technician)
                .andExpect(status().isForbidden());
        int ticketId = createTicket(sale, ticketJson(detailId));

        get("/api/admin/warranties", technician).andExpect(status().isOk());
        get("/api/admin/warranties/" + ticketId, technician).andExpect(status().isOk());
        moveTo(ticketId, technician, "{\"status\":\"CHECKING\"}")
                .andExpect(status().isOk());
        moveTo(ticketId, technician, "{\"status\":\"SENT_TO_VENDOR\",\"supplierId\":1}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(28006));
        moveTo(ticketId, technician, "{\"status\":\"DONE\",\"resolution\":\"REFUNDED\",\"refundAmount\":100,\"note\":\"x\"}")
                .andExpect(status().isForbidden());
        moveTo(ticketId, technician, "{\"status\":\"DONE\",\"resolution\":\"REPAIRED\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(28007));
        moveTo(ticketId, technician, "{\"status\":\"DONE\",\"resolution\":\"REPAIRED\",\"note\":\"Thay tu\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.history[2].changedBy").value("User tech@test.com"));
        moveTo(ticketId, technician, "{\"status\":\"RETURNED\"}")
                .andExpect(status().isForbidden());

        get("/api/admin/warranties", member).andExpect(status().isForbidden());
        get("/api/admin/warranties/" + ticketId, member).andExpect(status().isForbidden());
    }

    @Test
    void customerSeesOnlyTicketsOfOwnOrder() throws Exception {
        Order order = createDeliveredOrder(member, cpu, LocalDateTime.now().minusMonths(1));
        int ticketId = createTicket(sale, ticketJson(firstDetailId(order)));
        moveTo(ticketId, sale, "{\"status\":\"CHECKING\",\"note\":\"Ghi chu noi bo\"}").andExpect(status().isOk());

        get("/api/orders/" + order.getOrder_id() + "/warranties", member)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].status").value("CHECKING"))
                .andExpect(jsonPath("$[0].productName").value("Ryzen 5 7600"))
                .andExpect(jsonPath("$[0].timeline.length()").value(2))
                .andExpect(jsonPath("$[0].timeline[1].status").value("CHECKING"))
                .andExpect(jsonPath("$[0].timeline[1].note").doesNotExist());

        get("/api/orders/" + order.getOrder_id() + "/warranties", otherMember)
                .andExpect(status().isNotFound());
        get("/api/orders/" + order.getOrder_id() + "/warranties", admin)
                .andExpect(status().isForbidden());
    }

    @Test
    void productWithoutWarrantyMonthsIsHandled() throws Exception {
        Order order = createDeliveredOrder(member, cable, LocalDateTime.now().minusMonths(1));
        get("/api/admin/warranties/lookup?keyword=" + order.getOrderCode(), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].warrantyMonths").doesNotExist())
                .andExpect(jsonPath("$[0].warrantyUntil").doesNotExist())
                .andExpect(jsonPath("$[0].inWarranty").doesNotExist());

        post("/api/admin/warranties", sale, ticketJson(firstDetailId(order)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.inWarranty").value(false))
                .andExpect(jsonPath("$.warrantyOverridden").value(false));
        String marked = "{\"orderDetailId\":" + firstDetailId(order) + ",\"issueDescription\":\"Loi\",\"inWarranty\":true}";
        post("/api/admin/warranties", sale, marked)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.inWarranty").value(true));
    }

    @Test
    void productImportReadsOptionalWarrantyColumn() throws Exception {
        Object[][] newRows = {{"Ryzen 5 7600", "CPU-001", "CPU", "AMD", "100", 4790000, 1, null, "Có", 24}};
        upload(buildXlsx(NEW_PRODUCT_TITLES, newRows)).andExpect(status().isOk());
        assertEquals(24, (int) productRepository.findBySku("CPU-001").getWarrantyMonths());

        Object[][] oldRows = {{"Core i5", "CPU-002", "CPU", "Intel", "BX1", 4000000, 1, null, "Có"}};
        upload(buildXlsx(OLD_PRODUCT_TITLES, oldRows)).andExpect(status().isOk());
        assertNull(productRepository.findBySku("CPU-002").getWarrantyMonths());
        assertEquals(24, (int) productRepository.findBySku("CPU-001").getWarrantyMonths());

        Object[][] badRows = {{"Core i7", "CPU-003", "CPU", "Intel", "BX2", 6000000, 1, null, "Có", -3}};
        upload(buildXlsx(NEW_PRODUCT_TITLES, badRows)).andExpect(status().isBadRequest());
        assertNull(productRepository.findBySku("CPU-003"));

        MvcResult result = get("/api/admin/products/import-template", admin)
                .andExpect(status().isOk())
                .andReturn();
        Workbook workbook = new XSSFWorkbook(new ByteArrayInputStream(result.getResponse().getContentAsByteArray()));
        assertEquals("Bảo hành (tháng)", workbook.getSheetAt(0).getRow(0).getCell(9).getStringCellValue());
        assertFalse(workbook.getSheetAt(0).getRow(1).getCell(9) == null);
        workbook.close();
    }

    private ResultActions upload(byte[] bytes) throws Exception {
        MockMultipartHttpServletRequestBuilder builder = MockMvcRequestBuilders.multipart("/api/admin/products/import");
        builder.file(new MockMultipartFile("file", "products.xlsx", XLSX_TYPE, bytes));
        builder.cookie(tokenFor(admin));
        return mockMvc.perform(builder);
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
}
