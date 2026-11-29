package DTO;

import Model.OrderDetail;

public class AssemblyJobLineDTO {
    private int orderDetailId;
    private String name;
    private String spec;
    private int quantity;
    private OrderDetail.LineType lineType;
    private OrderDetail.Fulfillment fulfillment;

    public AssemblyJobLineDTO() {
    }

    public int getOrderDetailId() {
        return orderDetailId;
    }

    public void setOrderDetailId(int orderDetailId) {
        this.orderDetailId = orderDetailId;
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
}
