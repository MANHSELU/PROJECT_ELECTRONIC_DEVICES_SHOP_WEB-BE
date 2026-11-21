package Api;

import Interface.ImageService;
import Model.Category;
import Model.Order;
import Model.OrderDetail;
import Model.PriceTier;
import Model.ProductAttribute;
import Model.Products;
import Model.Users;
import Repository.category.CategoryRepository;
import Repository.product.OrderDetailRepository;
import Repository.product.OrderRepository;
import Repository.product.PriceTierRepository;
import Repository.product.ProductAttributeRepository;
import Repository.product.ProductRepository;
import Repository.user.UserRepository;
import Util.JwtUtil;
import com.example.SaleProject.SaleProjectApplication;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

// Lớp cha cho mọi test API: dựng Spring, xóa dữ liệu trước mỗi test và có các hàm tạo dữ liệu mẫu
@SpringBootTest(classes = SaleProjectApplication.class)
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class ApiTestBase {

    // Không gửi mail thật và không upload ảnh lên Cloudinary thật
    @MockitoBean
    protected JavaMailSender javaMailSender;
    @MockitoBean
    protected ImageService imageService;

    @Autowired
    protected MockMvc mockMvc;
    @Autowired
    protected JdbcTemplate jdbcTemplate;
    @Autowired
    protected JwtUtil jwtUtil;
    @Autowired
    protected PasswordEncoder passwordEncoder;
    @Autowired
    protected UserRepository userRepository;
    @Autowired
    protected CategoryRepository categoryRepository;
    @Autowired
    protected ProductRepository productRepository;
    @Autowired
    protected ProductAttributeRepository attributeRepository;
    @Autowired
    protected PriceTierRepository priceTierRepository;
    @Autowired
    protected OrderRepository orderRepository;
    @Autowired
    protected OrderDetailRepository orderDetailRepository;

    public static final String PASSWORD = "Test@1234";

    // Xóa sạch mọi bảng để các test không ảnh hưởng nhau
    @BeforeEach
    void cleanDatabase() {
        jdbcTemplate.execute("SET REFERENTIAL_INTEGRITY FALSE");
        List<String> tables = jdbcTemplate.queryForList(
                "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'PUBLIC' AND TABLE_TYPE = 'BASE TABLE'",
                String.class);
        for (String table : tables) {
            jdbcTemplate.execute("TRUNCATE TABLE \"" + table + "\" RESTART IDENTITY");
        }
        jdbcTemplate.execute("SET REFERENTIAL_INTEGRITY TRUE");
    }

    // ---------- Người dùng ----------

    protected Users createUser(String email, Users.Role role) {
        Users user = new Users();
        user.setUser_name("User " + email);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(PASSWORD));
        user.setRole(role);
        user.setIs_account_enabled(true);
        user.setStatus(Users.Status.ACTIVE);
        user.setPhone("0900000000");
        user.setAddress("1 Test Street");
        return userRepository.save(user);
    }

    protected Users createMember(String email) {
        return createUser(email, Users.Role.MEMBER);
    }

    protected Users createAdmin(String email) {
        return createUser(email, Users.Role.ADMIN);
    }

    // Cookie "token" giống như trình duyệt gửi sau khi đăng nhập
    protected Cookie tokenFor(Users user) {
        return new Cookie("token", jwtUtil.generateToken(user.getEmail()));
    }

    // ---------- Gọi API ----------

    protected ResultActions get(String url, Users user) throws Exception {
        return send(MockMvcRequestBuilders.get(url), user, null);
    }

    protected ResultActions post(String url, Users user, String json) throws Exception {
        return send(MockMvcRequestBuilders.post(url), user, json);
    }

    protected ResultActions patch(String url, Users user, String json) throws Exception {
        return send(MockMvcRequestBuilders.patch(url), user, json);
    }

    protected ResultActions delete(String url, Users user) throws Exception {
        return send(MockMvcRequestBuilders.delete(url), user, null);
    }

    // user = null nghĩa là chưa đăng nhập (không gửi cookie)
    private ResultActions send(MockHttpServletRequestBuilder request, Users user, String json) throws Exception {
        if (user != null) {
            request.cookie(tokenFor(user));
        }
        if (json != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(json);
        }
        return mockMvc.perform(request);
    }

    // ---------- Dữ liệu mẫu: danh mục, sản phẩm, đơn hàng ----------

    protected Category createCategory(String name, Category parent) {
        Category category = new Category();
        category.setCategory_name(name);
        category.setSlug(name.toLowerCase().replace(" ", "-"));
        category.setParent(parent);
        return categoryRepository.save(category);
    }

    protected Products createProduct(String name, String sku, Category category, String price, int quantity) {
        Products product = new Products();
        product.setProduct_name(name);
        product.setSku(sku);
        product.setCategory(category);
        product.setProduct_price(new BigDecimal(price));
        product.setQuantity(quantity);
        product.setDescription("Mo ta " + name);
        product.setManufacturer("Generic");
        product.setPart_number("PN-" + sku);
        product.setCreated_at(LocalDateTime.now());
        return productRepository.save(product);
    }

    protected void addAttribute(Products product, String name, String value) {
        ProductAttribute attribute = new ProductAttribute();
        attribute.setProduct(product);
        attribute.setAttr_name(name);
        attribute.setAttr_value(value);
        attributeRepository.save(attribute);
    }

    protected void addPriceTier(Products product, int minQty, String unitPrice) {
        PriceTier tier = new PriceTier();
        tier.setProduct(product);
        tier.setMinQty(minQty);
        tier.setUnitPrice(new BigDecimal(unitPrice));
        priceTierRepository.save(tier);
    }

    // Tạo sẵn một đơn hàng 1 dòng với trạng thái cho trước (không đi qua API)
    protected Order createOrderWithStatus(Users user, Products product, int quantity, Order.Status status) {
        Order order = new Order();
        order.setUsers(user);
        order.setStatus(status);
        order.setPaymentMethod(Order.PaymentMethod.COD);
        order.setPaymentStatus(Order.PaymentStatus.UNPAID);
        order.setReceiverName("Nguoi Nhan");
        order.setReceiverPhone("0901234567");
        order.setShippingAddress("1 Duong Test");
        order.setShippingFee(BigDecimal.ZERO);
        order.setDiscountAmount(BigDecimal.ZERO);
        order.setTotal_price(product.getProduct_price().multiply(BigDecimal.valueOf(quantity)));
        order.setOrder_Date(LocalDateTime.now());
        order.setCreatedAt(LocalDateTime.now());
        order.setOrderCode("DH-TEST-" + System.nanoTime());
        orderRepository.save(order);

        OrderDetail detail = new OrderDetail();
        detail.setOrder(order);
        detail.setProduct(product);
        detail.setQuantity(quantity);
        detail.setPrice(product.getProduct_price());
        orderDetailRepository.save(detail);
        return order;
    }

    // Đọc lại số lượng tồn kho từ DB
    protected int stockOf(Products product) {
        return productRepository.findById(product.getProduct_id()).get().getQuantity();
    }

    // Body JSON cho tạo đơn hàng với thông tin nhận hàng hợp lệ
    protected String orderJson(String extraFields) {
        String json = "{\"receiverName\":\"Nguyen Van A\",\"receiverPhone\":\"0912345678\","
                + "\"shippingAddress\":\"12 Le Loi, Quan 1\",\"paymentMethod\":\"COD\"";
        if (extraFields != null && !extraFields.isEmpty()) {
            json = json + "," + extraFields;
        }
        return json + "}";
    }

    // Thêm sản phẩm vào giỏ qua API
    protected void addToCart(Users user, Products product, int quantity) throws Exception {
        post("/api/cart/items", user,
                "{\"productId\":" + product.getProduct_id() + ",\"quantity\":" + quantity + "}");
    }
}
