package DTO;

import Model.OrderDetail;

import java.math.BigDecimal;

public class CounterOrderLineDTO {
    private OrderDetail.LineType lineType;
    private Integer productId;
    private String name;
    private String spec;
    private int quantity;
    private BigDecimal unitPrice;

    public CounterOrderLineDTO() {
    }

    public OrderDetail.LineType getLineType() {
        return lineType;
    }

    public void setLineType(OrderDetail.LineType lineType) {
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

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }
}
