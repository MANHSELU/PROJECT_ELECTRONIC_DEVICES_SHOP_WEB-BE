package Model;

import jakarta.persistence.*;

import java.math.BigDecimal;

// Bậc giá: mua từ minQty cái trở lên thì giá mỗi cái là unitPrice
@Entity
@Table(
        uniqueConstraints = @UniqueConstraint(name = "uk_price_tier_product_qty", columnNames = {"product_id", "min_qty"})
)
public class PriceTier {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private int id;
    @ManyToOne
    @JoinColumn(name = "product_id", nullable = false)
    @org.hibernate.annotations.OnDelete(action = org.hibernate.annotations.OnDeleteAction.CASCADE)
    private Products product;
    @Column(name = "min_qty", nullable = false)
    private int minQty;
    @Column(name = "unit_price", precision = 15, scale = 2, nullable = false)
    private BigDecimal unitPrice;

    public PriceTier() {
    }

    public PriceTier(int minQty, BigDecimal unitPrice) {
        this.minQty = minQty;
        this.unitPrice = unitPrice;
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

    public int getMinQty() {
        return minQty;
    }

    public void setMinQty(int minQty) {
        this.minQty = minQty;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }
}
