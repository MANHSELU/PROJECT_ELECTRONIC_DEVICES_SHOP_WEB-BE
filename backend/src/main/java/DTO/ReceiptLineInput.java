package DTO;

import Model.Products;

import java.math.BigDecimal;

public class ReceiptLineInput {
    private Products product;
    private String name;
    private int quantity;
    private BigDecimal purchasePrice;

    public ReceiptLineInput() {
    }

    public ReceiptLineInput(Products product, String name, int quantity, BigDecimal purchasePrice) {
        this.product = product;
        this.name = name;
        this.quantity = quantity;
        this.purchasePrice = purchasePrice;
    }

    public Products getProduct() {
        return product;
    }

    public void setProduct(Products product) {
        this.product = product;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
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
