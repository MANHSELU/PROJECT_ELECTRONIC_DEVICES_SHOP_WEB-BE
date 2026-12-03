package Api;

import Model.Category;
import Model.CustomerNote;
import Model.Order;
import Model.Products;
import Model.Quote;
import Model.Users;
import Repository.customer.CustomerNoteRepository;
import Repository.quote.QuoteRepository;
import Util.PhoneUtil;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CustomerProfileApiTest extends ApiTestBase {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private QuoteRepository quoteRepository;

    @Autowired
    private CustomerNoteRepository customerNoteRepository;

    private Users admin;
    private Users saleOne;
    private Users saleTwo;
    private Users technician;
    private Users member;
    private Products cpu;
    private int quoteNumber = 0;

    @BeforeEach
    void setUp() {
        admin = createAdmin("admin@test.com");
        saleOne = createUser("sale1@test.com", Users.Role.SALE);
        saleTwo = createUser("sale2@test.com", Users.Role.SALE);
        technician = createUser("tech@test.com", Users.Role.TECHNICIAN);
        member = createMember("member@test.com");
        member.setUser_name("Nguyen Van Member");
        member.setPhone("+84 912 345 678");
        member = userRepository.save(member);
        Category category = createCategory("CPU", null);
        cpu = createProduct("Ryzen 5", "CPU-R5", category, "1000000", 100);
    }

    private Order createWebOrder(Users user, Order.Status status, Order.PaymentMethod method,
                                 Order.PaymentStatus paymentStatus) {
        Order order = createOrderWithStatus(user, cpu, 1, status);
        order.setPaymentMethod(method);
        order.setPaymentStatus(paymentStatus);
        return orderRepository.save(order);
    }

    private Order createCounterOrder(String name, String phone, Order.Status status, Order.PaymentMethod method,
                                     Order.PaymentStatus paymentStatus) {
        Order order = createOrderWithStatus(null, cpu, 2, status);
        order.setSource(Order.Source.STAFF);
        order.setCreatedBy(saleOne);
        order.setCustomerName(name);
        order.setCustomerPhone(phone);
        order.setReceiverName(null);
        order.setReceiverPhone(null);
        order.setPaymentMethod(method);
        order.setPaymentStatus(paymentStatus);
        order.setDepositAmount(new BigDecimal("500000"));
        return orderRepository.save(order);
    }

    private Quote createQuote(Users creator, String name, String phone, Quote.Status status, LocalDateTime validUntil) {
        quoteNumber++;
        Quote quote = new Quote();
        quote.setQuoteCode("BG-TEST-" + quoteNumber);
        quote.setCustomerName(name);
        quote.setCustomerPhone(phone);
        quote.setCreatedBy(creator);
        quote.setStatus(status);
        quote.setValidUntil(validUntil);
        quote.setSubtotal(new BigDecimal("700000"));
        quote.setCreatedAt(LocalDateTime.now());
        return quoteRepository.save(quote);
    }

    private CustomerNote createNote(Users creator, String key, LocalDate followUpDate, boolean done) {
        CustomerNote note = new CustomerNote();
        note.setCustomerKey(key);
        note.setContent("Goi lai cho " + key);
        note.setFollowUpDate(followUpDate);
        note.setDone(done);
        note.setCreatedBy(creator);
        note.setCreatedAt(LocalDateTime.now());
        return customerNoteRepository.save(note);
    }

    private JsonNode readJson(String url, Users user) throws Exception {
        MvcResult result = get(url, user).andExpect(status().isOk()).andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    @Test
    void phoneIsNormalized() {
        assertEquals("0912345678", PhoneUtil.normalize("+84 912 345 678"));
        assertEquals("0912345678", PhoneUtil.normalize("0912.345.678"));
        assertEquals("0912345678", PhoneUtil.normalize("84912345678"));
        assertEquals("", PhoneUtil.normalize(null));
    }

    @Test
    void profileMergesMemberOrdersAndCounterOrdersWithSamePhone() throws Exception {
        createWebOrder(member, Order.Status.DELIVERED, Order.PaymentMethod.COD, Order.PaymentStatus.UNPAID);
        createCounterOrder("Anh Member", "0912 345 678", Order.Status.READY, Order.PaymentMethod.CASH,
                Order.PaymentStatus.UNPAID);
        createCounterOrder("Khach Le", "0988777666", Order.Status.READY, Order.PaymentMethod.CASH,
                Order.PaymentStatus.PAID);
        createQuote(saleOne, "Anh Member", "+84912345678", Quote.Status.SENT, LocalDateTime.now().plusDays(5));

        JsonNode profile = readJson("/api/admin/customer-profiles/0912345678", saleOne);
        JsonNode info = profile.get("info");
        assertEquals("0912345678", info.get("key").asText());
        assertEquals("Nguyen Van Member", info.get("name").asText());
        assertTrue(info.get("hasAccount").asBoolean());
        assertEquals(member.getUser_id(), info.get("userId").asInt());
        assertEquals(1, info.get("openQuoteCount").asInt());
        assertEquals(2, profile.get("orders").size());
        assertEquals(1, profile.get("quotes").size());
        assertEquals(2, profile.get("stats").get("orderCount").asInt());
        assertEquals(0, new BigDecimal("1500000").compareTo(profile.get("orders").get(0).get("remaining").decimalValue()));
        assertEquals("STAFF", profile.get("orders").get(0).get("source").asText());

        JsonNode samePerson = readJson("/api/admin/customer-profiles/+84912345678", saleOne);
        assertEquals(2, samePerson.get("orders").size());

        JsonNode byUserKey = readJson("/api/admin/customer-profiles/u" + member.getUser_id(), saleOne);
        assertEquals("0912345678", byUserKey.get("info").get("key").asText());

        JsonNode byReceiverPhone = readJson("/api/admin/customer-profiles/0901234567", saleOne);
        assertEquals("0912345678", byReceiverPhone.get("info").get("key").asText());

        JsonNode list = readJson("/api/admin/customer-profiles", admin);
        assertEquals(2, list.get("totalElements").asInt());

        JsonNode search = readJson("/api/admin/customer-profiles?keyword=0988", admin);
        assertEquals(1, search.get("totalElements").asInt());
        assertEquals("Khach Le", search.get("items").get(0).get("name").asText());
        assertFalse(search.get("items").get(0).get("hasAccount").asBoolean());

        JsonNode byName = readJson("/api/admin/customer-profiles?keyword=member", admin);
        assertEquals(1, byName.get("totalElements").asInt());
    }

    @Test
    void totalSpentFollowsRevenueRule() throws Exception {
        createWebOrder(member, Order.Status.DELIVERED, Order.PaymentMethod.COD, Order.PaymentStatus.UNPAID);
        createWebOrder(member, Order.Status.SHIPPING, Order.PaymentMethod.COD, Order.PaymentStatus.UNPAID);
        createWebOrder(member, Order.Status.READY, Order.PaymentMethod.VNPAY, Order.PaymentStatus.PAID);
        createWebOrder(member, Order.Status.CANCELLED, Order.PaymentMethod.BANK_TRANSFER, Order.PaymentStatus.UNPAID);
        createCounterOrder("Anh Member", "0912345678", Order.Status.DELIVERED, Order.PaymentMethod.CASH,
                Order.PaymentStatus.UNPAID);
        createCounterOrder("Khach Le", "0988777666", Order.Status.READY, Order.PaymentMethod.CASH,
                Order.PaymentStatus.UNPAID);

        JsonNode stats = readJson("/api/admin/customer-profiles/0912345678", admin).get("stats");
        assertEquals(0, new BigDecimal("4000000").compareTo(stats.get("totalSpent").decimalValue()));
        assertEquals(4, stats.get("orderCount").asInt());
        assertEquals(1, stats.get("cancelledCount").asInt());
        assertEquals(0, new BigDecimal("1333333").compareTo(stats.get("averageOrderValue").decimalValue()));

        JsonNode list = readJson("/api/admin/customer-profiles?sort=spent", admin);
        assertEquals("0912345678", list.get("items").get(0).get("key").asText());
        assertEquals(0, new BigDecimal("4000000").compareTo(list.get("items").get(0).get("totalSpent").decimalValue()));
        assertEquals(0, new BigDecimal("0").compareTo(list.get("items").get(1).get("totalSpent").decimalValue()));

        get("/api/admin/customer-profiles?sort=name", admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(29002));
        get("/api/admin/customer-profiles?size=0", admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(29001));
    }

    @Test
    void memberWithoutPhoneUsesUserIdKey() throws Exception {
        Users noPhone = createMember("nophone@test.com");
        noPhone.setPhone(null);
        noPhone = userRepository.save(noPhone);

        JsonNode profile = readJson("/api/admin/customer-profiles/u" + noPhone.getUser_id(), saleOne);
        assertEquals("u" + noPhone.getUser_id(), profile.get("info").get("key").asText());
        assertEquals("nophone@test.com", profile.get("info").get("email").asText());

        get("/api/admin/customer-profiles/0999999999", saleOne)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(29000));
    }

    @Test
    void saleAddsNoteAndOnlyOwnerCanTick() throws Exception {
        createCounterOrder("Khach Le", "0988777666", Order.Status.READY, Order.PaymentMethod.CASH,
                Order.PaymentStatus.UNPAID);

        MvcResult created = post("/api/admin/customer-profiles/0988.777.666/notes", saleOne,
                "{\"content\":\"Khach hen goi lai\",\"followUpDate\":\"" + LocalDate.now() + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerKey").value("0988777666"))
                .andExpect(jsonPath("$.done").value(false))
                .andReturn();
        int noteId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asInt();

        post("/api/admin/customer-profiles/0988777666/notes", saleOne, "{\"content\":\"  \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(29003));

        JsonNode profile = readJson("/api/admin/customer-profiles/0988777666", saleTwo);
        assertEquals(1, profile.get("notes").size());

        patch("/api/admin/customer-notes/" + noteId, saleTwo, "{\"done\":true}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(29005));
        patch("/api/admin/customer-notes/" + noteId, saleOne, "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(29006));
        patch("/api/admin/customer-notes/" + noteId, saleOne, "{\"done\":true}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.done").value(true));
        patch("/api/admin/customer-notes/" + noteId, admin, "{\"done\":false}")
                .andExpect(status().isForbidden());
        patch("/api/admin/customer-notes/" + noteId, saleOne, "{\"done\":false}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.done").value(false));
        patch("/api/admin/customer-notes/9999", saleOne, "{\"done\":true}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(29004));
    }

    @Test
    void followUpsAreScopedForSaleAndAdminSeesAll() throws Exception {
        createCounterOrder("Khach Le", "0988777666", Order.Status.READY, Order.PaymentMethod.CASH,
                Order.PaymentStatus.UNPAID);
        createNote(saleOne, "0988777666", LocalDate.now(), false);
        createNote(saleOne, "0988777666", LocalDate.now().minusDays(2), false);
        createNote(saleOne, "0988777666", LocalDate.now().plusDays(1), false);
        createNote(saleOne, "0988777666", LocalDate.now().minusDays(1), true);
        createNote(saleOne, "0988777666", null, false);
        createNote(saleTwo, "0988777666", LocalDate.now(), false);
        createQuote(saleOne, "Khach Le", "0988777666", Quote.Status.SENT, LocalDateTime.now().plusDays(2));
        createQuote(saleOne, "Khach Le", "0988777666", Quote.Status.SENT, LocalDateTime.now().plusDays(10));
        createQuote(saleOne, "Khach Le", "0988777666", Quote.Status.DRAFT, LocalDateTime.now().plusDays(1));
        createQuote(saleTwo, "Khach Khac", "0977111222", Quote.Status.SENT, LocalDateTime.now().plusDays(1));

        JsonNode saleItems = readJson("/api/admin/customer-follow-ups", saleOne);
        assertEquals(3, saleItems.size());
        assertEquals("NOTE", saleItems.get(0).get("type").asText());
        assertEquals(LocalDate.now().minusDays(2).toString(), saleItems.get(0).get("dueDate").asText());
        assertEquals("Khach Le", saleItems.get(0).get("customerName").asText());
        assertEquals("/admin/customers/0988777666", saleItems.get(0).get("link").asText());
        assertEquals("QUOTE", saleItems.get(2).get("type").asText());
        assertEquals("0988777666", saleItems.get(2).get("customerKey").asText());

        JsonNode adminItems = readJson("/api/admin/customer-follow-ups", admin);
        assertEquals(5, adminItems.size());
    }

    @Test
    void technicianAndMemberAreForbidden() throws Exception {
        get("/api/admin/customer-profiles", technician).andExpect(status().isForbidden());
        get("/api/admin/customer-profiles/0912345678", technician).andExpect(status().isForbidden());
        get("/api/admin/customer-follow-ups", technician).andExpect(status().isForbidden());
        post("/api/admin/customer-profiles/0912345678/notes", technician, "{\"content\":\"x\"}")
                .andExpect(status().isForbidden());
        get("/api/admin/customer-profiles", member).andExpect(status().isForbidden());
    }

    @Test
    void customerLookupStillWorks() throws Exception {
        get("/api/admin/customers?keyword=member", saleOne)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("member@test.com"));
    }
}
