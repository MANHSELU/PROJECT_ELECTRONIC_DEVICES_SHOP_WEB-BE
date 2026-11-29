package Config;

import Model.Users;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
public class DevAccountSeeder implements CommandLineRunner {
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        createUserIfMissing("Admin Demo", "admin@shop.local", "Admin@123", Users.Role.ADMIN);
        createUserIfMissing("Member Demo", "member@shop.local", "Member@123", Users.Role.MEMBER);
        createUserIfMissing("Sale Demo", "sale@shop.local", "Sale@123", Users.Role.SALE);
        createUserIfMissing("Tech Demo", "tech@shop.local", "Tech@123", Users.Role.TECHNICIAN);
    }

    // Chỉ tạo khi email chưa tồn tại
    private void createUserIfMissing(String name, String email, String rawPassword, Users.Role role) {
        Users existing = userRepository.FindByEmail(email);
        if (existing != null) {
            return;
        }
        Users user = new Users();
        user.setUser_name(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setIs_account_enabled(true);
        user.setStatus(Users.Status.ACTIVE);
        user.setPhone("0900000000");
        user.setAddress("1 Demo Street, Ho Chi Minh City");
        userRepository.save(user);
    }
}
