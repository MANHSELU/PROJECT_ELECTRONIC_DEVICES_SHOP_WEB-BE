package Model;

import java.math.BigDecimal;

import jakarta.persistence.*;
import org.hibernate.annotations.DynamicUpdate;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@DynamicUpdate
@Table(indexes = {
        @Index(name = "idx_products_part_number", columnList = "part_number"),
        @Index(name = "idx_products_manufacturer", columnList = "manufacturer")
})
public class Products {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "product_id")
    private int product_id;
    @ManyToOne
    @JoinColumn(name = "category_id")
    private Category category;
    @Column(name = "product_name")
    private String product_name;
    @Column(name = "quantity")
    private int quantity;
    @Column(name = "description")
    private String description;
    @Column(name = "product_price", precision = 15, scale = 2)
    private BigDecimal product_price;
    @OneToMany(mappedBy = "products")
    private List<Images> images;
    @Column(name = "sku", length = 64, unique = true)
    private String sku;
    @Column(name = "part_number", length = 100)
    private String part_number;
    @Column(name = "manufacturer", length = 100)
    private String manufacturer;
    @Column(name = "package_type", length = 50)
    private String package_type;
    @Column(name = "datasheet_url", length = 500)
    private String datasheet_url;
    @Column(name = "min_order_qty")
    private int min_order_qty = 1;
    @Column(name = "is_active")
    private boolean is_active = true;
    @Column(name = "sold_count")
    private int sold_count = 0;
    @Column(name = "created_at")
    private LocalDateTime created_at = LocalDateTime.now();
    @Column(name = "warranty_months")
    private Integer warrantyMonths;

    public Products() {
    }

    public Products(int product_id, Category category, String product_name, int quantity, String description, BigDecimal product_price, List<Images> images) {
        this.product_id = product_id;
        this.category = category;
        this.product_name = product_name;
        this.quantity = quantity;
        this.description = description;
        this.product_price = product_price;
        this.images = images;
    }

    public List<Images> getImages() {
        return images;
    }

    public void setImages(List<Images> images) {
        this.images = images;
    }

    public int getProduct_id() {
        return product_id;
    }

    public void setProduct_id(int product_id) {
        this.product_id = product_id;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public String getProduct_name() {
        return product_name;
    }

    public void setProduct_name(String product_name) {
        this.product_name = product_name;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getProduct_price() {
        return product_price;
    }

    public void setProduct_price(BigDecimal product_price) {
        this.product_price = product_price;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public String getPart_number() {
        return part_number;
    }

    public void setPart_number(String part_number) {
        this.part_number = part_number;
    }

    public String getManufacturer() {
        return manufacturer;
    }

    public void setManufacturer(String manufacturer) {
        this.manufacturer = manufacturer;
    }

    public String getPackage_type() {
        return package_type;
    }

    public void setPackage_type(String package_type) {
        this.package_type = package_type;
    }

    public String getDatasheet_url() {
        return datasheet_url;
    }

    public void setDatasheet_url(String datasheet_url) {
        this.datasheet_url = datasheet_url;
    }

    public int getMin_order_qty() {
        return min_order_qty;
    }

    public void setMin_order_qty(int min_order_qty) {
        this.min_order_qty = min_order_qty;
    }

    public boolean isIs_active() {
        return is_active;
    }

    public void setIs_active(boolean is_active) {
        this.is_active = is_active;
    }

    public int getSold_count() {
        return sold_count;
    }

    public void setSold_count(int sold_count) {
        this.sold_count = sold_count;
    }

    public LocalDateTime getCreated_at() {
        return created_at;
    }

    public void setCreated_at(LocalDateTime created_at) {
        this.created_at = created_at;
    }

    public Integer getWarrantyMonths() {
        return warrantyMonths;
    }

    public void setWarrantyMonths(Integer warrantyMonths) {
        this.warrantyMonths = warrantyMonths;
    }
}
