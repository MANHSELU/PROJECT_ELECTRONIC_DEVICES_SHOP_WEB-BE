package Config;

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
import java.util.HashMap;
import java.util.Map;

// Nạp dữ liệu mẫu khi chạy profile dev, chỉ nạp khi bảng danh mục còn trống
@Component
@Profile("dev")
@Order(1)
public class DevDataSeeder implements CommandLineRunner {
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
        if (categoryRepository.count() > 0) {
            return;
        }
        Map<String, Category> categories = createCategories();
        seedMicrocontrollers(categories);
        seedSensors(categories);
        seedPassives(categories);
        seedSemiconductors(categories);
        seedModulesAndTools(categories);
    }

    // ---------- Danh mục ----------

    private Map<String, Category> createCategories() {
        Map<String, Category> map = new HashMap<>();
        Category mcu = addCategory(map, "Vi điều khiển & kit phát triển", null, 1);
        addCategory(map, "Kit ESP32 & ESP8266", mcu, 1);
        addCategory(map, "Arduino & STM32", mcu, 2);

        Category sensor = addCategory(map, "Cảm biến", null, 2);
        addCategory(map, "Nhiệt độ & độ ẩm", sensor, 1);
        addCategory(map, "Khoảng cách & chuyển động", sensor, 2);

        Category passive = addCategory(map, "Linh kiện thụ động", null, 3);
        addCategory(map, "Điện trở", passive, 1);
        addCategory(map, "Tụ điện", passive, 2);

        Category semi = addCategory(map, "Linh kiện bán dẫn", null, 4);
        addCategory(map, "Diode", semi, 1);
        addCategory(map, "Transistor", semi, 2);
        addCategory(map, "IC", semi, 3);

        Category module = addCategory(map, "Module & giao tiếp", null, 5);
        addCategory(map, "Bluetooth & WiFi", module, 1);
        addCategory(map, "Nguồn & relay", module, 2);

        Category tool = addCategory(map, "Dụng cụ & phụ kiện", null, 6);
        addCategory(map, "Dụng cụ hàn", tool, 1);
        addCategory(map, "Dây & đầu nối", tool, 2);
        return map;
    }

    private Category addCategory(Map<String, Category> map, String name, Category parent, int sortOrder) {
        Category category = new Category();
        category.setCategory_name(name);
        category.setSlug(SlugUtil.toSlug(name));
        category.setParent(parent);
        category.setSort_order(sortOrder);
        Category saved = categoryRepository.save(category);
        map.put(name, saved);
        return saved;
    }

    // ---------- Sản phẩm ----------

    private void seedMicrocontrollers(Map<String, Category> c) {
        Category esp = c.get("Kit ESP32 & ESP8266");
        Category arduino = c.get("Arduino & STM32");
        addProduct(esp, "ESP32-DEVKIT-V1", "Kit ESP32 DevKit V1", "ESP32-WROOM-32E", "Espressif", "Module 38 chân",
                "https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32e_esp32-wroom-32ue_datasheet_en.pdf",
                135000, 50, 120, "Kit phát triển WiFi + Bluetooth dùng chip ESP32, có sẵn cổng USB nạp code.",
                "Điện áp", "3.3V", "Lõi", "Dual-core Xtensa LX6", "Tần số", "240MHz", "Flash", "4MB", "Giao tiếp", "WiFi, Bluetooth");
        addProduct(esp, "ESP8266-NODEMCU-V3", "Kit NodeMCU ESP8266 V3", "ESP-12E", "Espressif", "Module 30 chân",
                "https://www.espressif.com/sites/default/files/documentation/0a-esp8266ex_datasheet_en.pdf",
                85000, 35, 80, "Kit WiFi giá rẻ, dùng cho các dự án IoT nhỏ.",
                "Điện áp", "3.3V", "Lõi", "Tensilica L106", "Tần số", "80MHz", "Flash", "4MB", "Giao tiếp", "WiFi");
        addProduct(arduino, "ARDUINO-NANO-V3", "Arduino Nano V3 CH340", "ATMEGA328P", "Arduino", "Nano 30 chân",
                "https://ww1.microchip.com/downloads/en/DeviceDoc/ATmega328P-Datasheet.pdf",
                95000, 8, 60, "Board Arduino nhỏ gọn, chip ATmega328P, cổng mini USB.",
                "Điện áp", "5V", "Lõi", "AVR 8-bit", "Tần số", "16MHz", "Flash", "32KB");
        addProduct(arduino, "ARDUINO-UNO-R3", "Arduino Uno R3", "A000066", "Arduino", "DIP-28",
                "https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf",
                220000, 0, 90, "Board Arduino chính hãng phổ biến nhất cho người mới học.",
                "Điện áp", "5V", "Lõi", "AVR 8-bit", "Tần số", "16MHz", "Flash", "32KB");
        addProduct(arduino, "STM32F103C8T6-BLUEPILL", "Kit STM32F103C8T6 Blue Pill", "STM32F103C8T6", "STMicroelectronics", "LQFP-48",
                "https://www.st.com/resource/en/datasheet/stm32f103c8.pdf",
                75000, 22, 40, "Board STM32 lõi ARM Cortex-M3 giá rẻ.",
                "Điện áp", "3.3V", "Lõi", "ARM Cortex-M3", "Tần số", "72MHz", "Flash", "64KB");
    }

    private void seedSensors(Map<String, Category> c) {
        Category temp = c.get("Nhiệt độ & độ ẩm");
        Category motion = c.get("Khoảng cách & chuyển động");
        addProduct(temp, "SEN-DHT22", "Cảm biến nhiệt độ độ ẩm DHT22", "AM2302", "Aosong", "4 chân",
                "https://www.sparkfun.com/datasheets/Sensors/Temperature/DHT22.pdf",
                89000, 40, 70, "Đo nhiệt độ -40 đến 80 độ C và độ ẩm 0-100%.",
                "Điện áp", "3.3V", "Giao tiếp", "1-Wire", "Độ chính xác", "±0.5°C");
        addProduct(temp, "SEN-DS18B20", "Cảm biến nhiệt độ DS18B20", "DS18B20", "Maxim", "TO-92",
                "https://www.analog.com/media/en/technical-documentation/data-sheets/DS18B20.pdf",
                25000, 100, 55, "Cảm biến nhiệt độ số, giao tiếp 1-Wire.",
                "Điện áp", "5V", "Giao tiếp", "1-Wire", "Độ chính xác", "±0.5°C");
        addProduct(motion, "SEN-HCSR04", "Cảm biến siêu âm HC-SR04", "HC-SR04", "Generic", "Module 4 chân",
                "https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf",
                22000, 6, 100, "Đo khoảng cách 2cm - 400cm bằng sóng siêu âm.",
                "Điện áp", "5V", "Giao tiếp", "Digital", "Tầm đo", "400cm");
        addProduct(motion, "SEN-MPU6050", "Cảm biến gia tốc con quay MPU6050", "MPU-6050", "InvenSense", "Module GY-521",
                "https://invensense.tdk.com/wp-content/uploads/2015/02/MPU-6000-Datasheet1.pdf",
                48000, 0, 30, "Cảm biến 6 trục gồm gia tốc kế và con quay hồi chuyển.",
                "Điện áp", "3.3V", "Giao tiếp", "I2C", "Số trục", "6");
    }

    private void seedPassives(Map<String, Category> c) {
        Category resistor = c.get("Điện trở");
        Category capacitor = c.get("Tụ điện");
        addProduct(resistor, "RES-0603-10K", "Điện trở 10kΩ 0603 1%", "RC0603FR-0710KL", "Yageo", "SMD 0603",
                "https://www.yageo.com/upload/media/product/products/datasheet/rchip/PYu-RC_Group_51_RoHS_L_12.pdf",
                200, 5000, 400, "Điện trở dán 10kΩ sai số 1%.",
                "Điện trở", "10kΩ", "Công suất", "0.1W", "Sai số", "1%");
        addProduct(resistor, "RES-AXIAL-1K", "Điện trở 1kΩ 1/4W", "CFR-25JB-52-1K", "Yageo", "Xuyên lỗ axial",
                "https://www.yageo.com/upload/media/product/products/datasheet/lr/YAGEO_CFR_201.pdf",
                300, 3000, 250, "Điện trở xuyên lỗ 1kΩ sai số 5%.",
                "Điện trở", "1kΩ", "Công suất", "0.25W", "Sai số", "5%");
        addProduct(capacitor, "CAP-0603-100NF", "Tụ gốm 100nF 0603", "CC0603KRX7R9BB104", "Yageo", "SMD 0603",
                "https://www.yageo.com/upload/media/product/products/datasheet/mlcc/UPY-GPHC_X7R_6.3V-to-50V_18.pdf",
                300, 4000, 300, "Tụ lọc nhiễu nguồn 100nF X7R.",
                "Điện dung", "100nF", "Điện áp", "50V", "Sai số", "10%");
        addProduct(capacitor, "CAP-EL-100UF-16V", "Tụ hóa 100µF 16V", "100UF16V-5X11", "Samwha", "Radial 5x11",
                null, 1000, 10, 180, "Tụ hóa nhôm dùng lọc nguồn.",
                "Điện dung", "100µF", "Điện áp", "16V", "Sai số", "20%");
    }

    private void seedSemiconductors(Map<String, Category> c) {
        Category diode = c.get("Diode");
        Category transistor = c.get("Transistor");
        Category ic = c.get("IC");
        addProduct(diode, "DIO-1N4007", "Diode chỉnh lưu 1N4007", "1N4007", "Diodes Inc", "DO-41",
                "https://www.diodes.com/assets/Datasheets/ds28002.pdf",
                500, 1500, 200, "Diode chỉnh lưu 1A 1000V.",
                "Dòng điện", "1A", "Điện áp ngược", "1000V");
        addProduct(diode, "DIO-1N5819", "Diode Schottky 1N5819", "1N5819", "STMicroelectronics", "DO-41",
                "https://www.st.com/resource/en/datasheet/1n5819.pdf",
                800, 900, 90, "Diode Schottky sụt áp thấp 1A 40V.",
                "Dòng điện", "1A", "Điện áp ngược", "40V");
        addProduct(transistor, "TRA-2N2222A", "Transistor NPN 2N2222A", "2N2222A", "ON Semiconductor", "TO-92",
                "https://www.onsemi.com/pdf/datasheet/p2n2222a-d.pdf",
                1500, 600, 150, "Transistor NPN đa dụng 600mA 40V.",
                "Loại", "NPN", "Dòng điện", "0.6A", "Điện áp", "40V");
        addProduct(transistor, "MOS-IRF540N", "MOSFET IRF540N", "IRF540N", "Infineon", "TO-220",
                "https://www.infineon.com/dgdl/irf540n.pdf",
                12000, 5, 45, "MOSFET kênh N 33A 100V.",
                "Loại", "N-MOSFET", "Dòng điện", "33A", "Điện áp", "100V");
        addProduct(ic, "IC-LM7805", "IC ổn áp LM7805", "L7805CV", "STMicroelectronics", "TO-220",
                "https://www.st.com/resource/en/datasheet/l78.pdf",
                6000, 300, 210, "IC ổn áp tuyến tính 5V 1.5A.",
                "Điện áp ra", "5V", "Dòng điện", "1.5A");
        addProduct(ic, "IC-NE555", "IC định thời NE555", "NE555P", "Texas Instruments", "DIP-8",
                "https://www.ti.com/lit/ds/symlink/ne555.pdf",
                5000, 250, 130, "IC tạo xung và định thời kinh điển.",
                "Điện áp", "5V", "Số chân", "8");
        addProduct(ic, "IC-LM358", "IC khuếch đại thuật toán LM358", "LM358P", "Texas Instruments", "DIP-8",
                "https://www.ti.com/lit/ds/symlink/lm358.pdf",
                4500, 0, 75, "Op-amp kép đơn nguồn.",
                "Điện áp", "5V", "Số chân", "8");
    }

    private void seedModulesAndTools(Map<String, Category> c) {
        Category wireless = c.get("Bluetooth & WiFi");
        Category power = c.get("Nguồn & relay");
        Category solder = c.get("Dụng cụ hàn");
        Category wire = c.get("Dây & đầu nối");
        addProduct(wireless, "MOD-HC05", "Module Bluetooth HC-05", "HC-05", "Generic", "Module 6 chân",
                "https://www.electronicaestudio.com/docs/istd016A.pdf",
                110000, 25, 65, "Module Bluetooth 2.0 chế độ master/slave, giao tiếp UART.",
                "Điện áp", "3.3V", "Giao tiếp", "UART", "Bluetooth", "2.0");
        addProduct(power, "MOD-RELAY-5V-1CH", "Module relay 5V 1 kênh", "SRD-05VDC-SL-C", "Songle", "Module 3 chân",
                "https://www.circuitbasics.com/wp-content/uploads/2015/11/SRD-05VDC-SL-C-Datasheet.pdf",
                18000, 9, 85, "Relay 5V đóng ngắt tải 10A 250VAC.",
                "Điện áp", "5V", "Dòng điện", "10A", "Số kênh", "1");
        addProduct(solder, "TOOL-SOLDER-60W", "Mỏ hàn điều chỉnh nhiệt 60W", "ST-60W", "Generic", "Tay cầm 60W",
                null, 165000, 15, 50, "Mỏ hàn có núm chỉnh nhiệt 200-450 độ C.",
                "Công suất", "60W", "Điện áp", "220V");
        addProduct(wire, "CAB-DUPONT-MF-40", "Dây jumper đực-cái 40 sợi 20cm", "DUPONT-MF-40", "Generic", "Cuộn 40 sợi",
                null, 25000, 200, 160, "Dây cắm breadboard đực-cái dài 20cm.",
                "Chiều dài", "20cm", "Số sợi", "40");
    }

    // ---------- Hàm dùng chung ----------

    // attrs là các cặp: tên thông số, giá trị, tên, giá trị...
    private void addProduct(Category category, String sku, String name, String partNumber, String manufacturer,
                            String packageType, String datasheetUrl, long price, int quantity, int soldCount,
                            String description, String... attrs) {
        Products product = new Products();
        product.setCategory(category);
        product.setSku(sku);
        product.setProduct_name(name);
        product.setPart_number(partNumber);
        product.setManufacturer(manufacturer);
        product.setPackage_type(packageType);
        product.setDatasheet_url(datasheetUrl);
        product.setProduct_price(BigDecimal.valueOf(price));
        product.setQuantity(quantity);
        product.setSold_count(soldCount);
        product.setDescription(description);
        Products saved = productRepository.save(product);
        addImages(saved);
        addAttributes(saved, attrs);
    }

    // Mỗi sản phẩm có 2 ảnh minh họa, public_image_url để trống
    private void addImages(Products product) {
        for (int i = 1; i <= 2; i++) {
            Images image = new Images();
            image.setProducts(product);
            image.setImg_url("https://placehold.co/600x600?text=" + product.getSku() + "-" + i);
            imgRepository.save(image);
        }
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
