package Api;

import Model.Address;
import Model.Category;
import Model.Products;
import Model.Users;
import Repository.user.AddressRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AddressApiTest extends ApiTestBase {

    @Autowired
    private AddressRepository addressRepository;

    private Users member;
    private Users other;
    private Products product;

    @BeforeEach
    void setUpData() {
        member = createMember("member@test.com");
        other = createMember("other@test.com");
        Category category = createCategory("MCU", null);
        product = createProduct("ESP32", "ESP-001", category, "100000", 50);
    }

    private String addressJson(String name, String phone, String line) {
        return "{\"receiverName\":\"" + name + "\",\"phone\":\"" + phone + "\",\"addressLine\":\"" + line + "\"}";
    }

    private Address saveAddress(Users user, String name, String phone, String line) {
        Address address = new Address();
        address.setUser(user);
        address.setReceiverName(name);
        address.setPhone(phone);
        address.setAddressLine(line);
        address.setCreatedAt(LocalDateTime.now());
        return addressRepository.save(address);
    }

    @Test
    void firstAddressBecomesDefault() throws Exception {
        post("/api/addresses", member, addressJson("An", "0911111111", "1 Le Loi, Quan 1"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.receiverName").value("An"))
                .andExpect(jsonPath("$.isDefault").value(true));
        post("/api/addresses", member, addressJson("Binh", "0922222222", "2 Hai Ba Trung"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.isDefault").value(false));
        get("/api/addresses", member).andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void invalidAddressDataIsRejected() throws Exception {
        post("/api/addresses", member, addressJson("An", "123", "1 Le Loi, Quan 1"))
                .andExpect(status().isBadRequest());
        post("/api/addresses", member, addressJson(" ", "0911111111", "1 Le Loi, Quan 1"))
                .andExpect(status().isBadRequest());
        post("/api/addresses", member, addressJson("An", "0911111111", ""))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cannotHaveMoreThanTenAddresses() throws Exception {
        for (int i = 0; i < 10; i++) {
            post("/api/addresses", member, addressJson("An", "0911111111", "Dia chi so " + i))
                    .andExpect(status().isCreated());
        }
        post("/api/addresses", member, addressJson("An", "0911111111", "Dia chi so 11"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void updateChangesOnlySentFields() throws Exception {
        Address address = saveAddress(member, "An", "0911111111", "1 Le Loi, Quan 1");
        patch("/api/addresses/" + address.getId(), member, "{\"addressLine\":\"99 Tran Hung Dao\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.addressLine").value("99 Tran Hung Dao"))
                .andExpect(jsonPath("$.receiverName").value("An"));
    }

    @Test
    void setDefaultKeepsOnlyOneDefault() throws Exception {
        Address first = saveAddress(member, "An", "0911111111", "1 Le Loi, Quan 1");
        first.setDefault(true);
        addressRepository.save(first);
        Address second = saveAddress(member, "Binh", "0922222222", "2 Hai Ba Trung");
        patch("/api/addresses/" + second.getId() + "/default", member, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isDefault").value(true));
        assertEquals(false, addressRepository.findById(first.getId()).get().isDefault());
    }

    @Test
    void deletingDefaultPromotesAnotherAddress() throws Exception {
        Address first = saveAddress(member, "An", "0911111111", "1 Le Loi, Quan 1");
        first.setDefault(true);
        addressRepository.save(first);
        Address second = saveAddress(member, "Binh", "0922222222", "2 Hai Ba Trung");
        delete("/api/addresses/" + first.getId(), member).andExpect(status().isNoContent());
        assertEquals(true, addressRepository.findById(second.getId()).get().isDefault());
    }

    @Test
    void otherUsersAddressReturns404() throws Exception {
        Address address = saveAddress(member, "An", "0911111111", "1 Le Loi, Quan 1");
        patch("/api/addresses/" + address.getId(), other, "{\"receiverName\":\"X\"}")
                .andExpect(status().isNotFound());
        delete("/api/addresses/" + address.getId(), other).andExpect(status().isNotFound());
        patch("/api/addresses/" + address.getId() + "/default", other, null).andExpect(status().isNotFound());
        get("/api/addresses", other).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void addressesRequireLogin() throws Exception {
        get("/api/addresses", null).andExpect(status().isUnauthorized());
    }

    @Test
    void orderTakesReceiverFieldsFromAddress() throws Exception {
        Address address = saveAddress(member, "Nguyen Thi B", "0933333333", "5 Nguyen Hue");
        addToCart(member, product, 1);
        post("/api/orders", member,
                "{\"addressId\":" + address.getId() + ",\"paymentMethod\":\"COD\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.receiverName").value("Nguyen Thi B"))
                .andExpect(jsonPath("$.receiverPhone").value("0933333333"))
                .andExpect(jsonPath("$.shippingAddress").value("5 Nguyen Hue"));
    }

    @Test
    void addressIdOverridesSentReceiverFields() throws Exception {
        Address address = saveAddress(member, "Nguyen Thi B", "0933333333", "5 Nguyen Hue");
        addToCart(member, product, 1);
        post("/api/orders", member, orderJson("\"addressId\":" + address.getId()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.receiverName").value("Nguyen Thi B"))
                .andExpect(jsonPath("$.shippingAddress").value("5 Nguyen Hue"));
    }

    @Test
    void orderWithOtherUsersAddressReturns404() throws Exception {
        Address address = saveAddress(other, "Nguoi Khac", "0944444444", "9 Pasteur");
        addToCart(member, product, 1);
        post("/api/orders", member,
                "{\"addressId\":" + address.getId() + ",\"paymentMethod\":\"COD\"}")
                .andExpect(status().isNotFound());
        assertEquals(50, stockOf(product));
        assertEquals(0, orderRepository.count());
    }

    @Test
    void orderWithMissingAddressReturns404() throws Exception {
        addToCart(member, product, 1);
        post("/api/orders", member, "{\"addressId\":99999,\"paymentMethod\":\"COD\"}")
                .andExpect(status().isNotFound());
    }
}
