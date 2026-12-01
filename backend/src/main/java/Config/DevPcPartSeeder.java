package Config;

import Model.BuildSlot;
import Model.Category;
import Model.Images;
import Model.ProductAttribute;
import Model.Products;
import Repository.category.CategoryRepository;
import Repository.product.ImgRepository;
import Repository.product.ProductAttributeRepository;
import Repository.product.ProductRepository;
import Util.SlugUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
@Profile("dev")
@Order(2)
public class DevPcPartSeeder implements CommandLineRunner {
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private ProductAttributeRepository productAttributeRepository;
    @Autowired
    private ImgRepository imgRepository;

    @Override
    public void run(String... args) {
        seedCpus();
        seedMainboards();
        seedRams();
        seedVgas();
        seedStorages();
        seedPsus();
        seedCases();
        seedCoolers();
    }

    private void seedCpus() {
        Category category = createSlotCategory("CPU - Bộ vi xử lý", BuildSlot.CPU, 21);
        if (category == null) {
            return;
        }
        addPart(category, "PC-CPU-I5-12400F", "CPU Intel Core i5-12400F", "Intel", 2990000, 15,
                "CPU 6 nhân 12 luồng, xung tối đa 4.4GHz, không có iGPU.",
                "Socket", "LGA1700", "TDP (W)", "65", "Số nhân", "6");
        addPart(category, "PC-CPU-I7-14700K", "CPU Intel Core i7-14700K", "Intel", 9490000, 6,
                "CPU 20 nhân 28 luồng, xung tối đa 5.6GHz, mở khóa ép xung.",
                "Socket", "LGA1700", "TDP (W)", "125", "Số nhân", "20");
        addPart(category, "PC-CPU-R5-7600", "CPU AMD Ryzen 5 7600", "AMD", 4790000, 10,
                "CPU 6 nhân 12 luồng kiến trúc Zen 4, chỉ hỗ trợ DDR5.",
                "Socket", "AM5", "TDP (W)", "65", "Số nhân", "6");
        addPart(category, "PC-CPU-R7-7800X3D", "CPU AMD Ryzen 7 7800X3D", "AMD", 10990000, 0,
                "CPU 8 nhân 16 luồng với 3D V-Cache, tối ưu cho chơi game.",
                "Socket", "AM5", "TDP (W)", "120", "Số nhân", "8");
    }

    private void seedMainboards() {
        Category category = createSlotCategory("Mainboard - Bo mạch chủ", BuildSlot.MAINBOARD, 22);
        if (category == null) {
            return;
        }
        addPart(category, "PC-MB-B760M-A-D4", "Mainboard ASUS PRIME B760M-A D4", "ASUS", 2890000, 8,
                "Bo mạch chủ B760 cho Intel thế hệ 12/13/14, dùng RAM DDR4.",
                "Socket", "LGA1700", "Loại RAM", "DDR4", "Chuẩn mainboard", "mATX", "Số khe RAM", "4");
        addPart(category, "PC-MB-Z790-A-D5", "Mainboard MSI PRO Z790-A WIFI DDR5", "MSI", 5990000, 4,
                "Bo mạch chủ Z790 hỗ trợ ép xung CPU Intel, có WiFi 6E.",
                "Socket", "LGA1700", "Loại RAM", "DDR5", "Chuẩn mainboard", "ATX", "Số khe RAM", "4");
        addPart(category, "PC-MB-B650M-GX", "Mainboard Gigabyte B650M GAMING X AX", "Gigabyte", 4290000, 7,
                "Bo mạch chủ B650 cho AMD Ryzen 7000, có WiFi 6E.",
                "Socket", "AM5", "Loại RAM", "DDR5", "Chuẩn mainboard", "mATX", "Số khe RAM", "4");
        addPart(category, "PC-MB-A620I-LW", "Mainboard ASRock A620I Lightning WiFi", "ASRock", 3590000, 0,
                "Bo mạch chủ ITX nhỏ gọn cho AMD Ryzen 7000.",
                "Socket", "AM5", "Loại RAM", "DDR5", "Chuẩn mainboard", "ITX", "Số khe RAM", "2");
    }

    private void seedRams() {
        Category category = createSlotCategory("RAM", BuildSlot.RAM, 23);
        if (category == null) {
            return;
        }
        addPart(category, "PC-RAM-D4-8G-3200", "RAM Kingston Fury Beast 8GB DDR4 3200MHz", "Kingston", 590000, 40,
                "Thanh RAM 8GB DDR4 tản nhiệt nhôm.",
                "Loại RAM", "DDR4", "Dung lượng", "8GB", "Bus", "3200MHz");
        addPart(category, "PC-RAM-D4-16G-3200", "RAM Corsair Vengeance LPX 16GB DDR4 3200MHz", "Corsair", 1090000, 25,
                "Thanh RAM 16GB DDR4 tản thấp, dễ lắp với tản khí lớn.",
                "Loại RAM", "DDR4", "Dung lượng", "16GB", "Bus", "3200MHz");
        addPart(category, "PC-RAM-D5-16G-5600", "RAM Kingston Fury Beast 16GB DDR5 5600MHz", "Kingston", 1390000, 20,
                "Thanh RAM 16GB DDR5 hỗ trợ Intel XMP 3.0 và AMD EXPO.",
                "Loại RAM", "DDR5", "Dung lượng", "16GB", "Bus", "5600MHz");
        addPart(category, "PC-RAM-D5-16G-6000", "RAM G.Skill Ripjaws S5 16GB DDR5 6000MHz", "G.Skill", 1690000, 0,
                "Thanh RAM 16GB DDR5 bus cao cho máy chơi game.",
                "Loại RAM", "DDR5", "Dung lượng", "16GB", "Bus", "6000MHz");
    }

    private void seedVgas() {
        Category category = createSlotCategory("Card màn hình", BuildSlot.VGA, 24);
        if (category == null) {
            return;
        }
        addPart(category, "PC-VGA-RTX4060-V2X", "Card màn hình MSI GeForce RTX 4060 VENTUS 2X 8GB", "MSI", 7990000, 9,
                "Card đồ họa RTX 4060 8GB GDDR6, chơi tốt game Full HD.",
                "TDP (W)", "115", "Bộ nhớ", "8GB GDDR6");
        addPart(category, "PC-VGA-RTX4070S-DUAL", "Card màn hình ASUS Dual GeForce RTX 4070 SUPER 12GB", "ASUS", 16490000, 4,
                "Card đồ họa RTX 4070 SUPER 12GB GDDR6X cho game 2K.",
                "TDP (W)", "220", "Bộ nhớ", "12GB GDDR6X");
        addPart(category, "PC-VGA-RX7800XT-PULSE", "Card màn hình Sapphire PULSE Radeon RX 7800 XT 16GB", "Sapphire", 13990000, 3,
                "Card đồ họa AMD RX 7800 XT 16GB GDDR6.",
                "TDP (W)", "263", "Bộ nhớ", "16GB GDDR6");
        addPart(category, "PC-VGA-RTX4090-GOC", "Card màn hình Gigabyte GeForce RTX 4090 GAMING OC 24GB", "Gigabyte", 52990000, 0,
                "Card đồ họa cao cấp nhất cho game 4K và làm AI.",
                "TDP (W)", "450", "Bộ nhớ", "24GB GDDR6X");
    }

    private void seedStorages() {
        Category category = createSlotCategory("Ổ cứng SSD/HDD", BuildSlot.STORAGE, 25);
        if (category == null) {
            return;
        }
        addPart(category, "PC-SSD-KC3000-1TB", "SSD Kingston KC3000 1TB NVMe PCIe 4.0", "Kingston", 1990000, 20,
                "Ổ SSD M.2 NVMe tốc độ đọc 7000MB/s.",
                "Dung lượng", "1TB", "Chuẩn kết nối", "M.2 NVMe PCIe 4.0");
        addPart(category, "PC-SSD-990PRO-2TB", "SSD Samsung 990 PRO 2TB NVMe PCIe 4.0", "Samsung", 4590000, 6,
                "Ổ SSD M.2 NVMe cao cấp, tốc độ đọc 7450MB/s.",
                "Dung lượng", "2TB", "Chuẩn kết nối", "M.2 NVMe PCIe 4.0");
        addPart(category, "PC-SSD-MX500-500G", "SSD Crucial MX500 500GB SATA 2.5 inch", "Crucial", 990000, 15,
                "Ổ SSD SATA phổ thông cho máy văn phòng.",
                "Dung lượng", "500GB", "Chuẩn kết nối", "SATA III");
        addPart(category, "PC-HDD-WDBLUE-2TB", "HDD WD Blue 2TB 7200rpm", "Western Digital", 1490000, 0,
                "Ổ cứng HDD 3.5 inch lưu trữ dữ liệu dung lượng lớn.",
                "Dung lượng", "2TB", "Chuẩn kết nối", "SATA III");
    }

    private void seedPsus() {
        Category category = createSlotCategory("Nguồn máy tính", BuildSlot.PSU, 26);
        if (category == null) {
            return;
        }
        addPart(category, "PC-PSU-CM-MWE550", "Nguồn Cooler Master MWE 550 Bronze V2", "Cooler Master", 1190000, 12,
                "Nguồn 550W chuẩn 80 Plus Bronze.",
                "Công suất (W)", "550", "Chuẩn hiệu suất", "80 Plus Bronze");
        addPart(category, "PC-PSU-CORSAIR-CX650", "Nguồn Corsair CX650 80 Plus Bronze", "Corsair", 1590000, 10,
                "Nguồn 650W chuẩn 80 Plus Bronze, quạt 120mm êm.",
                "Công suất (W)", "650", "Chuẩn hiệu suất", "80 Plus Bronze");
        addPart(category, "PC-PSU-MSI-A850GL", "Nguồn MSI MAG A850GL PCIE5 80 Plus Gold", "MSI", 2790000, 5,
                "Nguồn 850W full modular, có cáp 12VHPWR cho card mới.",
                "Công suất (W)", "850", "Chuẩn hiệu suất", "80 Plus Gold");
        addPart(category, "PC-PSU-SEASONIC-GX1000", "Nguồn Seasonic FOCUS GX-1000 80 Plus Gold", "Seasonic", 4290000, 0,
                "Nguồn 1000W full modular cho cấu hình cao cấp.",
                "Công suất (W)", "1000", "Chuẩn hiệu suất", "80 Plus Gold");
    }

    private void seedCases() {
        Category category = createSlotCategory("Vỏ case", BuildSlot.CASE, 27);
        if (category == null) {
            return;
        }
        addPart(category, "PC-CASE-NZXT-H5F", "Vỏ case NZXT H5 Flow", "NZXT", 2190000, 6,
                "Vỏ case Mid Tower mặt lưới thoáng khí.",
                "Hỗ trợ mainboard", "ATX, mATX, ITX", "Kích thước", "Mid Tower");
        addPart(category, "PC-CASE-CORSAIR-4000D", "Vỏ case Corsair 4000D Airflow", "Corsair", 2490000, 4,
                "Vỏ case Mid Tower, đi dây gọn, kèm 2 quạt.",
                "Hỗ trợ mainboard", "ATX, mATX, ITX", "Kích thước", "Mid Tower");
        addPart(category, "PC-CASE-XIGMATEK-NYX", "Vỏ case Xigmatek NYX AIR 3F", "Xigmatek", 690000, 15,
                "Vỏ case nhỏ gọn giá rẻ, kèm 3 quạt.",
                "Hỗ trợ mainboard", "mATX, ITX", "Kích thước", "Mini Tower");
        addPart(category, "PC-CASE-CM-NR200P", "Vỏ case Cooler Master MasterBox NR200P", "Cooler Master", 2290000, 0,
                "Vỏ case ITX nhỏ gọn, lắp được card màn hình dài.",
                "Hỗ trợ mainboard", "ITX", "Kích thước", "Mini ITX");
    }

    private void seedCoolers() {
        Category category = createSlotCategory("Tản nhiệt", BuildSlot.COOLER, 28);
        if (category == null) {
            return;
        }
        addPart(category, "PC-COOL-DEEPCOOL-AK400", "Tản nhiệt khí Deepcool AK400", "Deepcool", 690000, 18,
                "Tản khí tháp đơn 4 ống đồng, quạt 120mm.",
                "Socket", "LGA1700, LGA1200, AM5, AM4", "Loại tản", "Tản khí");
        addPart(category, "PC-COOL-CM-HYPER212", "Tản nhiệt khí Cooler Master Hyper 212 Black", "Cooler Master", 790000, 10,
                "Tản khí phổ biến, hoạt động êm.",
                "Socket", "LGA1700, LGA1200, AM5, AM4", "Loại tản", "Tản khí");
        addPart(category, "PC-COOL-NZXT-KRAKEN360", "Tản nhiệt nước NZXT Kraken 360 RGB", "NZXT", 4990000, 3,
                "Tản nước AIO 360mm có màn hình LCD.",
                "Socket", "LGA1700, AM5, AM4", "Loại tản", "Tản nước AIO");
        addPart(category, "PC-COOL-AMD-WRAITH", "Tản nhiệt AMD Wraith Stealth", "AMD", 250000, 8,
                "Tản theo hộp của AMD, chỉ dùng cho CPU AMD.",
                "Socket", "AM5, AM4", "Loại tản", "Tản khí");
    }

    private Category createSlotCategory(String name, BuildSlot slot, int sortOrder) {
        if (hasCategoryWithSlot(slot)) {
            return null;
        }
        Category category = new Category();
        category.setCategory_name(name);
        category.setSlug(createUniqueSlug(name));
        category.setSort_order(sortOrder);
        category.setBuildSlot(slot.name());
        return categoryRepository.save(category);
    }

    private boolean hasCategoryWithSlot(BuildSlot slot) {
        List<Category> categories = categoryRepository.findAll();
        for (Category category : categories) {
            if (slot.name().equals(category.getBuildSlot())) {
                return true;
            }
        }
        return false;
    }

    private String createUniqueSlug(String name) {
        String baseSlug = SlugUtil.toSlug(name);
        String slug = baseSlug;
        int number = 2;
        while (categoryRepository.existsBySlug(slug)) {
            slug = baseSlug + "-" + number;
            number++;
        }
        return slug;
    }

    private void addPart(Category category, String sku, String name, String manufacturer, long price, int quantity,
                         String description, String... attrs) {
        if (productRepository.existsBySku(sku)) {
            return;
        }
        Products product = new Products();
        product.setCategory(category);
        product.setSku(sku);
        product.setProduct_name(name);
        product.setManufacturer(manufacturer);
        product.setPart_number(sku);
        product.setProduct_price(BigDecimal.valueOf(price));
        product.setQuantity(quantity);
        product.setDescription(description);
        Products saved = productRepository.save(product);
        addImage(saved);
        addAttributes(saved, attrs);
    }

    private void addImage(Products product) {
        Images image = new Images();
        image.setProducts(product);
        image.setImg_url("https://placehold.co/600x600?text=" + product.getSku());
        imgRepository.save(image);
    }

    private void addAttributes(Products product, String[] attrs) {
        int order = 1;
        for (int i = 0; i + 1 < attrs.length; i += 2) {
            ProductAttribute attribute = new ProductAttribute();
            attribute.setProduct(product);
            attribute.setAttr_name(attrs[i]);
            attribute.setAttr_value(attrs[i + 1]);
            attribute.setSort_order(order);
            productAttributeRepository.save(attribute);
            order++;
        }
    }
}
