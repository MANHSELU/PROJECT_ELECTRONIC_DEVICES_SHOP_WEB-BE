package DTO;

import Model.Order;

import java.time.LocalDateTime;
import java.util.List;

public class AssemblyJobDTO {
    private int orderId;
    private String orderCode;
    private Order.Status status;
    private String customerName;
    private Integer assignedTechnicianId;
    private String assignedTechnicianName;
    private String assemblyNote;
    private LocalDateTime assemblyStartedAt;
    private LocalDateTime assemblyFinishedAt;
    private LocalDateTime createdAt;
    private List<AssemblyJobLineDTO> lines;

    public AssemblyJobDTO() {
    }

    public int getOrderId() {
        return orderId;
    }

    public void setOrderId(int orderId) {
        this.orderId = orderId;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public void setOrderCode(String orderCode) {
        this.orderCode = orderCode;
    }

    public Order.Status getStatus() {
        return status;
    }

    public void setStatus(Order.Status status) {
        this.status = status;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public Integer getAssignedTechnicianId() {
        return assignedTechnicianId;
    }

    public void setAssignedTechnicianId(Integer assignedTechnicianId) {
        this.assignedTechnicianId = assignedTechnicianId;
    }

    public String getAssignedTechnicianName() {
        return assignedTechnicianName;
    }

    public void setAssignedTechnicianName(String assignedTechnicianName) {
        this.assignedTechnicianName = assignedTechnicianName;
    }

    public String getAssemblyNote() {
        return assemblyNote;
    }

    public void setAssemblyNote(String assemblyNote) {
        this.assemblyNote = assemblyNote;
    }

    public LocalDateTime getAssemblyStartedAt() {
        return assemblyStartedAt;
    }

    public void setAssemblyStartedAt(LocalDateTime assemblyStartedAt) {
        this.assemblyStartedAt = assemblyStartedAt;
    }

    public LocalDateTime getAssemblyFinishedAt() {
        return assemblyFinishedAt;
    }

    public void setAssemblyFinishedAt(LocalDateTime assemblyFinishedAt) {
        this.assemblyFinishedAt = assemblyFinishedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public List<AssemblyJobLineDTO> getLines() {
        return lines;
    }

    public void setLines(List<AssemblyJobLineDTO> lines) {
        this.lines = lines;
    }
}
