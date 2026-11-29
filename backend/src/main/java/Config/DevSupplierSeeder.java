package Config;

import Model.Supplier;
import Repository.product.SupplierRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
@Profile("dev")
public class DevSupplierSeeder implements CommandLineRunner {
    @Autowired
    private SupplierRepository supplierRepository;

    @Override
    public void run(String... args) {
        if (supplierRepository.count() > 0) {
            return;
        }
        addSupplier("Công ty Linh Kiện Minh Phát", "0901234567", "Zalo 0901234567 (anh Phát)", "Chuyên CPU, mainboard, RAM");
        addSupplier("Nhà phân phối Gaming Gear Sài Gòn", "0912345678", "Zalo 0912345678 (chị Lan)", "Chuyên VGA, nguồn, tản nhiệt");
    }

    private void addSupplier(String name, String phone, String zalo, String note) {
        Supplier supplier = new Supplier();
        supplier.setName(name);
        supplier.setPhone(phone);
        supplier.setZalo(zalo);
        supplier.setNote(note);
        supplier.setActive(true);
        supplier.setCreatedAt(LocalDateTime.now());
        supplierRepository.save(supplier);
    }
}
