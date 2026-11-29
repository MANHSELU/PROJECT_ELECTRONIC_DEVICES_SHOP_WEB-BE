package DTO;

import java.math.BigDecimal;

public class StockReceiptLineRequestDTO {
    private Integer productId;
    private String newProductName;
    private String newProductSku;
    private Integer newProductCategoryId;
    private BigDecimal plannedSalePrice;
    private int quantity;
    private BigDecimal purchasePrice;

    public StockReceiptLineRequestDTO() {
    }

    public Integer getProductId() {
        return productId;
    }

    public void setProductId(Integer productId) {
        this.productId = productId;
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
}
