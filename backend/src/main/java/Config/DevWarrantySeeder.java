package Config;

import Model.Products;
import Repository.product.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@Profile("dev")
@Order(3)
public class DevWarrantySeeder implements CommandLineRunner {
    private static final String PC_PART_SKU_PREFIX = "PC-";

    @Autowired
    private ProductRepository productRepository;

    @Override
    public void run(String... args) {
        List<Products> products = productRepository.findAll();
        for (Products product : products) {
            if (!needsWarranty(product)) {
                continue;
            }
            Integer months = getMonthsForSlot(product.getCategory().getBuildSlot());
            if (months == null) {
                continue;
            }
            product.setWarrantyMonths(months);
            productRepository.save(product);
        }
    }

    private boolean needsWarranty(Products product) {
        if (product.getWarrantyMonths() != null) {
            return false;
        }
        if (product.getSku() == null || !product.getSku().startsWith(PC_PART_SKU_PREFIX)) {
            return false;
        }
        return product.getCategory() != null;
    }

    private Integer getMonthsForSlot(String slot) {
        if (slot == null) {
            return null;
        }
        if (slot.equals("CASE") || slot.equals("COOLER")) {
            return 12;
        }
        return 36;
    }
}
