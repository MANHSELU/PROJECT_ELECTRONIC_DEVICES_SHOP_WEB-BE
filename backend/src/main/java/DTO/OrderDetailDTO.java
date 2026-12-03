package DTO;

import Model.OrderDetail;

import java.math.BigDecimal;

public class OrderDetailDTO {
    private int orderDetailId;
    private Integer productId;
    private String productName;
    private int quantity;
    private BigDecimal price;
    private BigDecimal lineTotal;
    private OrderDetail.LineType lineType;
    private OrderDetail.Fulfillment fulfillment;
    private String name;
    private String spec;
    private String imageUrl;

    public OrderDetailDTO() {
    }

    public int getOrderDetailId() {
        return orderDetailId;
    }

    public void setOrderDetailId(int orderDetailId) {
        this.orderDetailId = orderDetailId;
    }

    public Integer getProductId() {
        return productId;
    }

    public void setProductId(Integer productId) {
        this.productId = productId;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public BigDecimal getLineTotal() {
        return lineTotal;
    }

    public void setLineTotal(BigDecimal lineTotal) {
        this.lineTotal = lineTotal;
    }

    public OrderDetail.LineType getLineType() {
        return lineType;
    }

    public void setLineType(OrderDetail.LineType lineType) {
        this.lineType = lineType;
    }

    public OrderDetail.Fulfillment getFulfillment() {
        return fulfillment;
    }

    public void setFulfillment(OrderDetail.Fulfillment fulfillment) {
        this.fulfillment = fulfillment;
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

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
