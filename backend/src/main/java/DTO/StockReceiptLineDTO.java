package DTO;

import java.math.BigDecimal;

public class StockReceiptLineDTO {
    private int id;
    private Integer productId;
    private String sku;
    private String name;
    private String newProductName;
    private String newProductSku;
    private Integer newProductCategoryId;
    private BigDecimal plannedSalePrice;
    private int quantity;
    private BigDecimal purchasePrice;
    private BigDecimal lineTotal;

    public StockReceiptLineDTO() {
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public Integer getProductId() {
        return productId;
    }

    public void setProductId(Integer productId) {
        this.productId = productId;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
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

    public Integer getNewProductCategoryId() {
        return newProductCategoryId;
    }

    public void setNewProductCategoryId(Integer newProductCategoryId) {
        this.newProductCategoryId = newProductCategoryId;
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

    public BigDecimal getLineTotal() {
        return lineTotal;
    }

    public void setLineTotal(BigDecimal lineTotal) {
        this.lineTotal = lineTotal;
    }
}
