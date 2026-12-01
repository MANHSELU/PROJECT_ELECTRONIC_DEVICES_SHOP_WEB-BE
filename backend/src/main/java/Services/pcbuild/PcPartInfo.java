package Services.pcbuild;

import Model.BuildSlot;
import Model.Products;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

public class PcPartInfo {
    private Products product;
    private BuildSlot slot;
    private int quantity;
    private Map<String, String> attributes = new LinkedHashMap<>();

    public PcPartInfo(Products product, BuildSlot slot, int quantity) {
        this.product = product;
        this.slot = slot;
        this.quantity = quantity;
    }

    public Products getProduct() {
        return product;
    }

    public BuildSlot getSlot() {
        return slot;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public Map<String, String> getAttributes() {
        return attributes;
    }

    public String getName() {
        return product.getProduct_name();
    }

    public int getStock() {
        return product.getQuantity();
    }

    public BigDecimal getPrice() {
        if (product.getProduct_price() == null) {
            return BigDecimal.ZERO;
        }
        return product.getProduct_price();
    }

    public String getAttribute(String name) {
        String value = attributes.get(name);
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }
}
