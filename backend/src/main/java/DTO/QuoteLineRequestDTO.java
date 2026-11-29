package DTO;

import Model.QuoteLine;

import java.math.BigDecimal;

public class QuoteLineRequestDTO {
    private QuoteLine.LineType lineType;
    private Integer productId;
    private String name;
    private String spec;
    private Integer quantity;
    private BigDecimal unitPrice;
    private Integer warrantyMonths;
    private String note;

    public QuoteLineRequestDTO() {
    }

    public QuoteLine.LineType getLineType() {
        return lineType;
    }

    public void setLineType(QuoteLine.LineType lineType) {
        this.lineType = lineType;
    }

    public Integer getProductId() {
        return productId;
    }

    public void setProductId(Integer productId) {
        this.productId = productId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSpec() {
        return spec;
    }

    public void setSpec(String spec) {
        this.spec = spec;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public Integer getWarrantyMonths() {
        return warrantyMonths;
    }

    public void setWarrantyMonths(Integer warrantyMonths) {
        this.warrantyMonths = warrantyMonths;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
