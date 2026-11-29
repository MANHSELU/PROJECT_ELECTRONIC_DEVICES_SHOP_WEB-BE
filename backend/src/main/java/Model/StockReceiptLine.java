package Model;

import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(name = "stock_receipt_line")
public class StockReceiptLine {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "line_id")
    private int id;
    @ManyToOne
    @JoinColumn(name = "receipt_id")
    private StockReceipt receipt;
    @ManyToOne
    @JoinColumn(name = "product_id")
    private Products product;
    @Column(name = "item_name", length = 300)
    private String itemName;
    @Column(name = "new_product_name", length = 300)
    private String newProductName;
    @Column(name = "new_product_sku", length = 64)
    private String newProductSku;
    @ManyToOne
    @JoinColumn(name = "new_product_category_id")
    private Category newProductCategory;
    @Column(name = "planned_sale_price", precision = 15, scale = 2)
    private BigDecimal plannedSalePrice;
    @Column(name = "quantity")
    private int quantity;
    @Column(name = "purchase_price", precision = 15, scale = 2)
    private BigDecimal purchasePrice;

    public StockReceiptLine() {
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public StockReceipt getReceipt() {
        return receipt;
    }

    public void setReceipt(StockReceipt receipt) {
        this.receipt = receipt;
    }

    public Products getProduct() {
        return product;
    }

    public void setProduct(Products product) {
        this.product = product;
    }

    public String getItemName() {
        return itemName;
    }

    public void setItemName(String itemName) {
        this.itemName = itemName;
    }

    public String getNewProductName() {
        return newProductName;
    }

    public void setNewProductName(String newProductName) {
        this.newProductName = newProductName;
    }

    public String getNewProductSku() {
        return newProductSku;
    }

    public void setNewProductSku(String newProductSku) {
        this.newProductSku = newProductSku;
    }

    public Category getNewProductCategory() {
        return newProductCategory;
    }

    public void setNewProductCategory(Category newProductCategory) {
        this.newProductCategory = newProductCategory;
    }

    public BigDecimal getPlannedSalePrice() {
        return plannedSalePrice;
    }

    public void setPlannedSalePrice(BigDecimal plannedSalePrice) {
        this.plannedSalePrice = plannedSalePrice;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getPurchasePrice() {
        return purchasePrice;
    }

    public void setPurchasePrice(BigDecimal purchasePrice) {
        this.purchasePrice = purchasePrice;
    }
}
