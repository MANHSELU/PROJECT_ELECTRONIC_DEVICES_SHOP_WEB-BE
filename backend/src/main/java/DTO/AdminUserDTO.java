package DTO;

import Model.Users;

public class AdminUserDTO {
    private int user_id;
    private String user_name;
    private String email;
    private Users.Role role;
    private Users.Status status;
    private boolean is_account_enabled;
    private String phone;
    private String address;
    private long orderCount;

    public AdminUserDTO(Users u) {
        this.user_id = u.getUser_id();
        this.user_name = u.getUser_name();
        this.email = u.getEmail();
        this.role = u.getRole();
        this.status = u.getStatus();
        this.is_account_enabled = u.isIs_account_enabled();
        this.phone = u.getPhone();
        this.address = u.getAddress();
    }

    public int getUser_id() { return user_id; }
    public String getUser_name() { return user_name; }
    public String getEmail() { return email; }
    public Users.Role getRole() { return role; }
    public Users.Status getStatus() { return status; }
    public boolean isIs_account_enabled() { return is_account_enabled; }
    public String getPhone() { return phone; }
    public String getAddress() { return address; }
    public long getOrderCount() { return orderCount; }
    public void setOrderCount(long orderCount) { this.orderCount = orderCount; }
}
