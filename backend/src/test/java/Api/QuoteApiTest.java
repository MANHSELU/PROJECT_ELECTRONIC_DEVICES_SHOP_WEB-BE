package Api;

import Exceptions.AppException;
import Interface.QuoteService;
import Model.Category;
import Model.Images;
import Model.Products;
import Model.Users;
import Repository.product.ImgRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class QuoteApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private QuoteService quoteService;

    @Autowired
    private ImgRepository imgRepository;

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
        cpu = createProduct("Ryzen 5", "CPU-001", category, "100000", 10);
        cpu.setWarrantyMonths(36);
        productRepository.save(cpu);
        addPriceTier(cpu, 5, "90000");
        ram = createProduct("RAM 16GB", "RAM-001", category, "50000", 1);
    }

    private String stockLine(Products product, int quantity, String unitPrice) {
        String json = "{\"lineType\":\"STOCK\",\"productId\":" + product.getProduct_id()
                + ",\"quantity\":" + quantity + ",\"warrantyMonths\":36,\"note\":\"Bao hanh hang\"";
        if (unitPrice != null) {
            json = json + ",\"unitPrice\":" + unitPrice;
        }
        return json + "}";
    }

    private String customLine() {
        return "{\"lineType\":\"CUSTOM\",\"name\":\"Card do hoa RTX 9090\",\"spec\":\"24GB GDDR7\","
                + "\"quantity\":1,\"unitPrice\":30000000}";
    }

    private String quoteJson(String validUntil, String lines) {
        String json = "{\"customerName\":\"Tran Van B\",\"customerPhone\":\"0987654321\","
                + "\"customerNote\":\"Can may choi game\",\"note\":\"Bao gia noi bo\"";
        if (validUntil != null) {
            json = json + ",\"validUntil\":\"" + validUntil + "\"";
        }
        return json + ",\"lines\":[" + lines + "]}";
    }

    private JsonNode readJson(ResultActions result) throws Exception {
        MvcResult mvcResult = result.andReturn();
        return objectMapper.readTree(mvcResult.getResponse().getContentAsString());
    }

    private JsonNode createQuote(Users user, String json) throws Exception {
        ResultActions result = post("/api/admin/quotes", user, json);
        result.andExpect(status().isCreated());
        return readJson(result);
    }

    private JsonNode createDefaultQuote() throws Exception {
        return createQuote(sale, quoteJson(null, stockLine(cpu, 5, null) + "," + stockLine(ram, 3, "45000") + "," + customLine()));
    }

    @Test
    void createQuoteWithStockAndCustomLines() throws Exception {
        JsonNode quote = createDefaultQuote();

        String today = LocalDateTime.now().toLocalDate().toString().replace("-", "");
        assertEquals("BG" + today + "-0001", quote.get("quoteCode").asText());
        assertEquals("DRAFT", quote.get("status").asText());
        assertNotNull(quote.get("shareToken").asText());
        assertEquals(36, quote.get("shareToken").asText().length());
        assertEquals("User sale@test.com", quote.get("createdBy").asText());

        LocalDateTime validUntil = LocalDateTime.parse(quote.get("validUntil").asText());
        assertTrue(validUntil.isAfter(LocalDateTime.now().plusDays(3).minusMinutes(5)));
        assertTrue(validUntil.isBefore(LocalDateTime.now().plusDays(3).plusMinutes(5)));

        JsonNode lines = quote.get("lines");
        assertEquals(3, lines.size());

        assertEquals("STOCK", lines.get(0).get("lineType").asText());
        assertEquals("Ryzen 5", lines.get(0).get("name").asText());
        assertEquals(0, lines.get(0).get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("90000")));
        assertEquals(10, lines.get(0).get("stockQuantity").asInt());
        assertEquals("IN_STOCK", lines.get(0).get("availability").asText());
        assertEquals(36, lines.get(0).get("warrantyMonths").asInt());

        assertEquals(0, lines.get(1).get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("50000")));
        assertEquals(1, lines.get(1).get("stockQuantity").asInt());
        assertEquals("NEED_ORDER", lines.get(1).get("availability").asText());

        assertEquals("CUSTOM", lines.get(2).get("lineType").asText());
        assertEquals("CUSTOM", lines.get(2).get("availability").asText());
        assertTrue(lines.get(2).get("productId").isNull());
        assertEquals("24GB GDDR7", lines.get(2).get("spec").asText());

        assertEquals(0, quote.get("subtotal").decimalValue().compareTo(new java.math.BigDecimal("30600000")));

        Users otherSale = createUser("sale2@test.com", Users.Role.SALE);
        JsonNode second = createQuote(otherSale, quoteJson(null, customLine()));
        assertEquals("BG" + today + "-0002", second.get("quoteCode").asText());

        get("/api/admin/quotes?status=DRAFT&keyword=0987654321&page=0&size=10", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.items[0].quoteCode").value("BG" + today + "-0002"))
                .andExpect(jsonPath("$.items[0].createdBy").value("User sale2@test.com"))
                .andExpect(jsonPath("$.items[1].customerName").value("Tran Van B"));

        get("/api/admin/quotes/" + quote.get("id").asInt(), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lines.length()").value(3));
    }

    @Test
    void stockLineTakesWarrantyFromProduct() throws Exception {
        cpu.setWarrantyMonths(24);
        productRepository.save(cpu);
        String line = "{\"lineType\":\"STOCK\",\"productId\":" + cpu.getProduct_id() + ",\"quantity\":1}";

        JsonNode quote = createQuote(sale, quoteJson(null, line));

        assertEquals(24, quote.get("lines").get(0).get("warrantyMonths").asInt());
    }

    private String plainLine(Products product, int quantity) {
        return "{\"lineType\":\"STOCK\",\"productId\":" + product.getProduct_id() + ",\"quantity\":" + quantity + "}";
    }

    private String customerJson(String name, String phone, String lines) {
        return "{\"customerName\":\"" + name + "\",\"customerPhone\":\"" + phone + "\",\"lines\":[" + lines + "]}";
    }

    private void expectRejected(String json) throws Exception {
        post("/api/admin/quotes", sale, json).andExpect(status().isBadRequest());
    }

    @Test
    void rejectsBadCustomerInfo() throws Exception {
        expectRejected(customerJson("A", "0987654321", customLine()));
        expectRejected(customerJson("N".repeat(101), "0987654321", customLine()));
        expectRejected(customerJson("Anh Ba", "abc", customLine()));
        expectRejected(customerJson("Anh Ba", "", customLine()));
        expectRejected("{\"customerName\":\"Anh Ba\",\"lines\":[" + customLine() + "]}");
        expectRejected("{\"customerName\":\"Anh Ba\",\"customerPhone\":\"0987654321\",\"note\":\"" + "n".repeat(1001)
                + "\",\"lines\":[" + customLine() + "]}");
    }

    @Test
    void storesPhoneWithoutSpaces() throws Exception {
        JsonNode quote = createQuote(sale, customerJson("Anh Ba", "0912 345 678", customLine()));

        assertEquals("0912345678", quote.get("customerPhone").asText());
    }

    @Test
    void rejectsBadLines() throws Exception {
        expectRejected(customerJson("Anh Ba", "0987654321", plainLine(cpu, 1000)));
        expectRejected(customerJson("Anh Ba", "0987654321", "{\"lineType\":\"CUSTOM\",\"name\":\"Day\",\"quantity\":1,\"unitPrice\":0}"));
        expectRejected(customerJson("Anh Ba", "0987654321", "{\"lineType\":\"CUSTOM\",\"name\":\"Day\",\"quantity\":1,\"unitPrice\":1000000001}"));
        expectRejected(customerJson("Anh Ba", "0987654321", plainLine(cpu, 1) + "," + plainLine(cpu, 2)));

        String many = customLine();
        for (int i = 0; i < 100; i++) {
            many = many + "," + customLine();
        }
        expectRejected(customerJson("Anh Ba", "0987654321", many));

        ram.setIs_active(false);
        productRepository.save(ram);
        expectRejected(customerJson("Anh Ba", "0987654321", plainLine(ram, 1)));
    }

    @Test
    void rejectsValidUntilTooFar() throws Exception {
        String tooFar = LocalDateTime.now().plusDays(91).withNano(0).toString();
        expectRejected(quoteJson(tooFar, customLine()));
    }

    @Test
    void ignoresClientPriceForStockLine() throws Exception {
        JsonNode quote = createQuote(sale, quoteJson(null, stockLine(cpu, 1, "1")));

        assertEquals(0, quote.get("lines").get(0).get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("100000")));
    }

    @Test
    void keepsQuotedPriceUntilQuantityChanges() throws Exception {
        JsonNode quote = createQuote(sale, quoteJson(null, plainLine(cpu, 1)));
        int id = quote.get("id").asInt();
        cpu.setProduct_price(new java.math.BigDecimal("120000"));
        productRepository.save(cpu);

        JsonNode same = readJson(patch("/api/admin/quotes/" + id, sale, quoteJson(null, plainLine(cpu, 1))).andExpect(status().isOk()));
        assertEquals(0, same.get("lines").get(0).get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("100000")));

        JsonNode changed = readJson(patch("/api/admin/quotes/" + id, sale, quoteJson(null, plainLine(cpu, 2))).andExpect(status().isOk()));
        assertEquals(0, changed.get("lines").get(0).get("unitPrice").decimalValue().compareTo(new java.math.BigDecimal("120000")));
    }

    @Test
    void unlinksCustomer() throws Exception {
        Users member = createMember("linked@test.com");
        JsonNode quote = createQuote(sale, "{\"customerId\":" + member.getUser_id() + ","
                + customerJson("Anh Ba", "0987654321", customLine()).substring(1));
        assertEquals(member.getUser_id(), quote.get("customerId").asInt());

        JsonNode edited = readJson(patch("/api/admin/quotes/" + quote.get("id").asInt(), sale,
                "{\"customerId\":null,\"customerName\":\"Chi Tu\"}").andExpect(status().isOk()));

        assertTrue(edited.get("customerId").isNull());
    }

    @Test
    void quoteDoesNotTouchStock() throws Exception {
        JsonNode quote = createDefaultQuote();
        int id = quote.get("id").asInt();
        post("/api/admin/quotes/" + id + "/send", sale, null).andExpect(status().isOk());
        patch("/api/admin/quotes/" + id, sale, quoteJson(null, stockLine(cpu, 8, null))).andExpect(status().isOk());
        post("/api/admin/quotes/" + id + "/cancel", sale, null).andExpect(status().isOk());

        assertEquals(10, stockOf(cpu));
        assertEquals(1, stockOf(ram));
        Integer movements = jdbcTemplate.queryForObject("select count(*) from stock_movement", Integer.class);
        assertEquals(0, movements.intValue());
    }

    @Test
    void editSentQuoteKeepsToken() throws Exception {
        JsonNode quote = createDefaultQuote();
        int id = quote.get("id").asInt();
        String token = quote.get("shareToken").asText();

        post("/api/admin/quotes/" + id + "/send", sale, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SENT"));

        JsonNode edited = readJson(patch("/api/admin/quotes/" + id, sale,
                "{\"customerName\":\"Tran Van C\",\"lines\":[" + customLine() + "]}").andExpect(status().isOk()));
        assertEquals("SENT", edited.get("status").asText());
        assertEquals(token, edited.get("shareToken").asText());
        assertEquals("Tran Van C", edited.get("customerName").asText());
        assertEquals("0987654321", edited.get("customerPhone").asText());
        assertEquals(1, edited.get("lines").size());
        assertEquals(0, edited.get("subtotal").decimalValue().compareTo(new java.math.BigDecimal("30000000")));

        get("/api/quotes/view/" + token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerName").value("Tran Van C"));

        post("/api/admin/quotes/" + id + "/cancel", sale, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
        patch("/api/admin/quotes/" + id, sale, "{\"customerName\":\"Khac\"}").andExpect(status().isConflict());
    }

    @Test
    void expiredQuoteCanBeExtended() throws Exception {
        JsonNode quote = createDefaultQuote();
        int id = quote.get("id").asInt();
        post("/api/admin/quotes/" + id + "/send", sale, null).andExpect(status().isOk());
        jdbcTemplate.update("update quote set valid_until = ? where quote_id = ?",
                LocalDateTime.now().minusDays(1), id);

        get("/api/admin/quotes/" + id, sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EXPIRED"))
                .andExpect(jsonPath("$.expired").value(true));

        get("/api/admin/quotes?status=EXPIRED", sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        patch("/api/admin/quotes/" + id, sale, "{\"note\":\"Gia moi\"}").andExpect(status().isBadRequest());
        patch("/api/admin/quotes/" + id, sale,
                "{\"validUntil\":\"" + LocalDateTime.now().minusHours(1).withNano(0) + "\"}")
                .andExpect(status().isBadRequest());

        String future = LocalDateTime.now().plusDays(5).withNano(0).toString();
        patch("/api/admin/quotes/" + id, sale, "{\"validUntil\":\"" + future + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SENT"))
                .andExpect(jsonPath("$.expired").value(false))
                .andExpect(jsonPath("$.shareToken").value(quote.get("shareToken").asText()));
    }

    @Test
    void publicQuoteHidesInternalFields() throws Exception {
        JsonNode quote = createDefaultQuote();
        int id = quote.get("id").asInt();
        String token = quote.get("shareToken").asText();
        post("/api/admin/quotes/" + id + "/send", sale, null).andExpect(status().isOk());

        ResultActions result = get("/api/quotes/view/" + token, null).andExpect(status().isOk());
        JsonNode view = readJson(result);
        assertEquals(quote.get("quoteCode").asText(), view.get("quoteCode").asText());
        assertFalse(view.get("expired").asBoolean());
        assertEquals(3, view.get("lines").size());
        assertEquals("IN_STOCK", view.get("lines").get(0).get("availability").asText());
        assertFalse(view.has("createdBy"));
        assertFalse(view.has("id"));
        assertFalse(view.has("note"));
        assertFalse(view.has("customerId"));
        assertFalse(view.has("shareToken"));
        String body = result.andReturn().getResponse().getContentAsString();
        assertFalse(body.contains("sale@test.com"));
        assertFalse(body.contains("User sale"));
        assertFalse(body.contains("purchasePrice"));
        assertFalse(body.contains("email"));
        assertFalse(body.contains("Bao gia noi bo"));

        jdbcTemplate.update("update quote set valid_until = ? where quote_id = ?",
                LocalDateTime.now().minusDays(1), id);
        get("/api/quotes/view/" + token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expired").value(true))
                .andExpect(jsonPath("$.status").value("EXPIRED"));
    }

    @Test
    void quoteLinesReturnProductImageUrl() throws Exception {
        Images image = new Images();
        image.setProducts(cpu);
        image.setImg_url("/demo/cpu.svg");
        imgRepository.save(image);

        JsonNode quote = createQuote(sale, quoteJson(null, stockLine(cpu, 1, null) + "," + customLine()));
        assertEquals("/demo/cpu.svg", quote.get("lines").get(0).get("imageUrl").asText());
        assertTrue(quote.get("lines").get(1).get("imageUrl").isNull());

        int id = quote.get("id").asInt();
        get("/api/admin/quotes/" + id, sale)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lines[0].imageUrl").value("/demo/cpu.svg"));

        post("/api/admin/quotes/" + id + "/send", sale, null).andExpect(status().isOk());
        ResultActions result = get("/api/quotes/view/" + quote.get("shareToken").asText(), null);
        JsonNode view = readJson(result.andExpect(status().isOk()));
        assertEquals("/demo/cpu.svg", view.get("lines").get(0).get("imageUrl").asText());
        assertTrue(view.get("lines").get(1).get("imageUrl").isNull());
    }

    @Test
    void unknownTokenIs404() throws Exception {
        JsonNode quote = createDefaultQuote();
        get("/api/quotes/view/khong-co-token-nay", null).andExpect(status().isNotFound());
        get("/api/quotes/view/" + quote.get("shareToken").asText(), null).andExpect(status().isNotFound());
        get("/api/admin/quotes/99999", sale).andExpect(status().isNotFound());
    }

    @Test
    void markOrderedOnlyForOpenQuotes() throws Exception {
        int draftId = createDefaultQuote().get("id").asInt();
        quoteService.markOrdered(draftId, null);
        get("/api/admin/quotes/" + draftId, sale).andExpect(jsonPath("$.status").value("ORDERED"));
        assertThrows(AppException.class, () -> quoteService.markOrdered(draftId, null));
        patch("/api/admin/quotes/" + draftId, sale, "{\"note\":\"x\"}").andExpect(status().isConflict());
        post("/api/admin/quotes/" + draftId + "/cancel", sale, null).andExpect(status().isConflict());

        int expiredId = createDefaultQuote().get("id").asInt();
        post("/api/admin/quotes/" + expiredId + "/send", sale, null).andExpect(status().isOk());
        jdbcTemplate.update("update quote set valid_until = ? where quote_id = ?",
                LocalDateTime.now().minusDays(1), expiredId);
        assertThrows(AppException.class, () -> quoteService.markOrdered(expiredId, null));

        int cancelledId = createDefaultQuote().get("id").asInt();
        post("/api/admin/quotes/" + cancelledId + "/cancel", sale, null).andExpect(status().isOk());
        assertThrows(AppException.class, () -> quoteService.markOrdered(cancelledId, null));
    }

    @Test
    void technicianCannotAccessQuotes() throws Exception {
        JsonNode quote = createDefaultQuote();
        int id = quote.get("id").asInt();
        Users member = createMember("member@test.com");

        get("/api/admin/quotes", tech).andExpect(status().isForbidden());
        get("/api/admin/quotes/" + id, tech).andExpect(status().isForbidden());
        post("/api/admin/quotes", tech, quoteJson(null, customLine())).andExpect(status().isForbidden());
        patch("/api/admin/quotes/" + id, tech, "{\"note\":\"x\"}").andExpect(status().isForbidden());
        post("/api/admin/quotes/" + id + "/send", tech, null).andExpect(status().isForbidden());
        post("/api/admin/quotes/" + id + "/cancel", tech, null).andExpect(status().isForbidden());
        get("/api/admin/quotes", member).andExpect(status().isForbidden());
        get("/api/admin/quotes", null).andExpect(status().isUnauthorized());
        get("/api/admin/quotes", admin).andExpect(status().isOk());
    }
}
