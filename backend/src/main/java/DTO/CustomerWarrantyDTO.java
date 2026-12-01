package DTO;

import java.time.LocalDateTime;
import java.util.List;

public class CustomerWarrantyDTO {
    private int id;
    private String code;
    private String productName;
    private String serialNumber;
    private String status;
    private String resolution;
    private LocalDateTime receivedAt;
    private LocalDateTime returnedAt;
    private List<CustomerWarrantyStepDTO> timeline;

    public CustomerWarrantyDTO() {
    }

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public String getSerialNumber() {
        return serialNumber;
    }

    public void setSerialNumber(String serialNumber) {
        this.serialNumber = serialNumber;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getResolution() {
        return resolution;
    }

    public void setResolution(String resolution) {
        this.resolution = resolution;
    }

    public LocalDateTime getReceivedAt() {
        return receivedAt;
    }

    public void setReceivedAt(LocalDateTime receivedAt) {
        this.receivedAt = receivedAt;
    }

    public LocalDateTime getReturnedAt() {
        return returnedAt;
    }

    public void setReturnedAt(LocalDateTime returnedAt) {
        this.returnedAt = returnedAt;
    }

    public List<CustomerWarrantyStepDTO> getTimeline() {
        return timeline;
    }

    public void setTimeline(List<CustomerWarrantyStepDTO> timeline) {
        this.timeline = timeline;
    }
}
