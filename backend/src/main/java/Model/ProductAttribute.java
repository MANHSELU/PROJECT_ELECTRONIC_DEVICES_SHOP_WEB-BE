package Model;

import jakarta.persistence.*;

// Thông số kỹ thuật của một sản phẩm (ví dụ: Điện áp = 3.3V)
@Entity
@Table(
        uniqueConstraints = @UniqueConstraint(name = "uk_product_attr_name", columnNames = {"product_id", "attr_name"}),
        indexes = @Index(name = "idx_attr_name_value", columnList = "attr_name, attr_value")
)
public class ProductAttribute {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private int id;
    @ManyToOne
    @JoinColumn(name = "product_id", nullable = false)
    @org.hibernate.annotations.OnDelete(action = org.hibernate.annotations.OnDeleteAction.CASCADE)
    private Products product;
    @Column(name = "attr_name", length = 80, nullable = false)
    private String attr_name;
    @Column(name = "attr_value", length = 120, nullable = false)
    private String attr_value;
    @Column(name = "unit", length = 20)
    private String unit;
    @Column(name = "sort_order")
    private int sort_order = 0;

    public ProductAttribute() {
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public Products getProduct() {
        return product;
    }

    public void setProduct(Products product) {
        this.product = product;
    }

    public String getAttr_name() {
        return attr_name;
    }

    public void setAttr_name(String attr_name) {
        this.attr_name = attr_name;
    }

    public String getAttr_value() {
        return attr_value;
    }

    public void setAttr_value(String attr_value) {
        this.attr_value = attr_value;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public int getSort_order() {
        return sort_order;
    }

    public void setSort_order(int sort_order) {
        this.sort_order = sort_order;
    }
}
