package Services.customer;

import Model.Order;
import Model.Quote;
import Model.Users;

import java.util.ArrayList;
import java.util.List;

public class CustomerGroup {
    private String key;
    private String name;
    private String phone;
    private String email;
    private Users user;
    private List<Order> orders = new ArrayList<>();
    private List<Quote> quotes = new ArrayList<>();

    public CustomerGroup(String key) {
        this.key = key;
    }

    public String getKey() {
        return key;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Users getUser() {
        return user;
    }

    public void setUser(Users user) {
        this.user = user;
    }

    public List<Order> getOrders() {
        return orders;
    }

    public List<Quote> getQuotes() {
        return quotes;
    }
}
