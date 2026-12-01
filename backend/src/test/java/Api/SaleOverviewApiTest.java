package Api;

import Model.Category;
import Model.Order;
import Model.Products;
import Model.Quote;
import Model.Users;
import Repository.quote.QuoteRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SaleOverviewApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private QuoteRepository quoteRepository;

    private Users admin;
    private Users saleOne;
    private Users saleTwo;
    private Users member;
    private Products cpu;
    private int quoteNumber = 0;

    @BeforeEach
    void setUp() {
        admin = createAdmin("admin@test.com");
        saleOne = createUser("sale1@test.com", Users.Role.SALE);
        saleTwo = createUser("sale2@test.com", Users.Role.SALE);
        member = createMember("member@test.com");
        Category category = createCategory("CPU", null);
        cpu = createProduct("Ryzen 5", "CPU-R5", category, "1000000", 100);
    }

    private Order createStaffOrder(Users creator, Order.Status status, Order.PaymentMethod method,
                                   Order.PaymentStatus paymentStatus, LocalDateTime createdAt) {
        Order order = createOrderWithStatus(member, cpu, 1, status);
        order.setPaymentMethod(method);
        order.setPaymentStatus(paymentStatus);
        order.setCreatedAt(createdAt);
        if (creator != null) {
            order.setSource(Order.Source.STAFF);
            order.setCreatedBy(creator);
        }
        return orderRepository.save(order);
    }

    private Order createCashDelivered(Users creator) {
        return createStaffOrder(creator, Order.Status.DELIVERED, Order.PaymentMethod.CASH,
                Order.PaymentStatus.UNPAID, LocalDateTime.now());
    }

    private Quote createQuote(Users creator, Quote.Status status, LocalDateTime validUntil) {
        quoteNumber++;
        Quote quote = new Quote();
        quote.setQuoteCode("BG-TEST-" + quoteNumber);
        quote.setCustomerName("Khach " + quoteNumber);
        quote.setCustomerPhone("0911111111");
        quote.setCreatedBy(creator);
        quote.setStatus(status);
        quote.setValidUntil(validUntil);
        quote.setSubtotal(new BigDecimal("500000"));
        quote.setCreatedAt(LocalDateTime.now());
        return quoteRepository.save(quote);
    }

    private JsonNode readOverview(String url, Users user) throws Exception {
        MvcResult result = get(url, user).andExpect(status().isOk()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private void createSampleData() {
        createCashDelivered(saleOne);
        createStaffOrder(saleOne, Order.Status.READY, Order.PaymentMethod.CASH,
                Order.PaymentStatus.UNPAID, LocalDateTime.now());
        createStaffOrder(saleTwo, Order.Status.READY, Order.PaymentMethod.BANK_TRANSFER,
                Order.PaymentStatus.PAID, LocalDateTime.now());
        createStaffOrder(null, Order.Status.PENDING, Order.PaymentMethod.VNPAY,
                Order.PaymentStatus.PAID, LocalDateTime.now());
        createQuote(saleOne, Quote.Status.SENT, LocalDateTime.now().plusDays(5));
        createQuote(saleOne, Quote.Status.ORDERED, LocalDateTime.now().plusDays(5));
        createQuote(saleOne, Quote.Status.DRAFT, LocalDateTime.now().plusDays(5));
        createQuote(saleTwo, Quote.Status.SENT, LocalDateTime.now().plusDays(2));
    }

    @Test
    void saleSeesOnlyOwnOrdersAndQuotes() throws Exception {
        createSampleData();

        JsonNode overview = readOverview("/api/admin/overview?period=7d", saleOne);
        assertFalse(overview.get("allStaff").asBoolean());
        assertEquals(saleOne.getUser_id(), overview.get("staffId").asInt());
        assertEquals(0, overview.get("staffOptions").size());
        JsonNode kpis = overview.get("kpis");
        assertEquals(2, kpis.get("ordersCreated").asInt());
        assertEquals(1, kpis.get("ordersDelivered").asInt());
        assertEquals(0, new BigDecimal("1000000").compareTo(kpis.get("revenue").decimalValue()));
        assertEquals(2, kpis.get("quotesSent").asInt());
        assertEquals(1, kpis.get("quotesOrdered").asInt());
        assertEquals(1, overview.get("followUpQuotes").size());
        assertEquals("BG-TEST-1", overview.get("followUpQuotes").get(0).get("quoteCode").asText());
        assertEquals(1, overview.get("ordersByStatus").get("READY").asInt());
        assertEquals(1, overview.get("quotesByStatus").get("DRAFT").asInt());
        assertEquals(1, overview.get("topProducts").size());
        assertEquals(2, overview.get("topProducts").get(0).get("soldQuantity").asInt());

        JsonNode ignoredFilter = readOverview("/api/admin/overview?period=7d&staffId=" + saleTwo.getUser_id(), saleOne);
        assertEquals(saleOne.getUser_id(), ignoredFilter.get("staffId").asInt());
        assertEquals(2, ignoredFilter.get("kpis").get("ordersCreated").asInt());
    }

    @Test
    void adminSeesWholeShopAndCanFilterByStaff() throws Exception {
        createSampleData();

        JsonNode overview = readOverview("/api/admin/overview?period=30d", admin);
        assertTrue(overview.get("allStaff").asBoolean());
        assertEquals(3, overview.get("staffOptions").size());
        assertEquals(4, overview.get("kpis").get("ordersCreated").asInt());
        assertEquals(3, overview.get("kpis").get("quotesSent").asInt());
        assertEquals(2, overview.get("followUpQuotes").size());
        assertEquals("BG-TEST-4", overview.get("followUpQuotes").get(0).get("quoteCode").asText());

        JsonNode filtered = readOverview("/api/admin/overview?period=30d&staffId=" + saleTwo.getUser_id(), admin);
        assertFalse(filtered.get("allStaff").asBoolean());
        assertEquals(1, filtered.get("kpis").get("ordersCreated").asInt());
        assertEquals(1, filtered.get("kpis").get("quotesSent").asInt());
        assertEquals(0, filtered.get("kpis").get("quotesOrdered").asInt());
        assertEquals(1, filtered.get("followUpQuotes").size());

        get("/api/admin/overview?period=30d&staffId=9999", admin)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(26001));
    }

    @Test
    void conversionRateIsOrderedQuotesOverSentQuotes() throws Exception {
        createQuote(saleOne, Quote.Status.SENT, LocalDateTime.now().plusDays(3));
        createQuote(saleOne, Quote.Status.EXPIRED, LocalDateTime.now().minusDays(1));
        createQuote(saleOne, Quote.Status.ORDERED, LocalDateTime.now().plusDays(3));
        createQuote(saleOne, Quote.Status.DRAFT, LocalDateTime.now().plusDays(3));
        createQuote(saleOne, Quote.Status.CANCELLED, LocalDateTime.now().plusDays(3));

        JsonNode kpis = readOverview("/api/admin/overview?period=this_month", saleOne).get("kpis");
        assertEquals(3, kpis.get("quotesSent").asInt());
        assertEquals(1, kpis.get("quotesOrdered").asInt());
        assertEquals(33.3, kpis.get("conversionRate").asDouble(), 0.001);

        JsonNode empty = readOverview("/api/admin/overview?period=7d", saleTwo).get("kpis");
        assertEquals(0, empty.get("quotesSent").asInt());
        assertEquals(0.0, empty.get("conversionRate").asDouble(), 0.001);
    }

    @Test
    void revenueFollowsDashboardRule() throws Exception {
        createCashDelivered(saleOne);
        createStaffOrder(saleOne, Order.Status.DELIVERED, Order.PaymentMethod.COD,
                Order.PaymentStatus.UNPAID, LocalDateTime.now());
        createStaffOrder(saleOne, Order.Status.READY, Order.PaymentMethod.BANK_TRANSFER,
                Order.PaymentStatus.PAID, LocalDateTime.now());
        createStaffOrder(saleOne, Order.Status.READY, Order.PaymentMethod.CASH,
                Order.PaymentStatus.UNPAID, LocalDateTime.now());
        createStaffOrder(saleOne, Order.Status.SHIPPING, Order.PaymentMethod.COD,
                Order.PaymentStatus.UNPAID, LocalDateTime.now());
        createStaffOrder(saleOne, Order.Status.DELIVERED, Order.PaymentMethod.CASH,
                Order.PaymentStatus.UNPAID, LocalDateTime.now().minusDays(10));

        JsonNode overview = readOverview("/api/admin/overview?period=7d", saleOne);
        JsonNode kpis = overview.get("kpis");
        assertEquals(0, new BigDecimal("3000000").compareTo(kpis.get("revenue").decimalValue()));
        assertEquals(3, kpis.get("revenueOrders").asInt());
        assertEquals(0, new BigDecimal("1000000").compareTo(kpis.get("averageOrderValue").decimalValue()));
        assertEquals(5, kpis.get("ordersCreated").asInt());

        JsonNode days = overview.get("revenueByDay");
        assertEquals(7, days.size());
        JsonNode today = days.get(6);
        assertEquals(0, new BigDecimal("3000000").compareTo(today.get("revenue").decimalValue()));
        assertEquals(3, today.get("orderCount").asInt());

        JsonNode previous = overview.get("previousKpis");
        assertEquals(0, new BigDecimal("1000000").compareTo(previous.get("revenue").decimalValue()));
        assertEquals(1, previous.get("ordersDelivered").asInt());
    }

    @Test
    void lastMonthCoversWholePreviousMonth() throws Exception {
        JsonNode overview = readOverview("/api/admin/overview?period=last_month", saleOne);
        String fromDate = overview.get("fromDate").asText();
        assertTrue(fromDate.endsWith("-01"));
        int days = overview.get("revenueByDay").size();
        assertTrue(days >= 28 && days <= 31);
    }

    @Test
    void otherRolesAreForbiddenAndPeriodIsChecked() throws Exception {
        Users technician = createUser("tech@test.com", Users.Role.TECHNICIAN);
        get("/api/admin/overview?period=7d", technician).andExpect(status().isForbidden());
        get("/api/admin/overview?period=7d", member).andExpect(status().isForbidden());
        get("/api/admin/overview?period=90d", saleOne)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(26000));
    }
}
