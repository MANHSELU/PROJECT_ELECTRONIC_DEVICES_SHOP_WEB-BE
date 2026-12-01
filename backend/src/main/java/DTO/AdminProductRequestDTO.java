package DTO;

import java.math.BigDecimal;
import java.util.List;

public class AdminProductRequestDTO {
    private List<PriceTierDTO> priceTiers;
    private String name;
    private String sku;
    private String partNumber;
    private String manufacturer;
    private String packageType;
    private String datasheetUrl;
    private String description;
    private BigDecimal price;
    private Integer quantity;
    private Integer categoryId;
    private Integer minOrderQty;
    private List<ProductAttributeDTO> attributes;
    private Boolean isActive;
    private Integer warrantyMonths;
    private Boolean clearWarranty;

    public Integer getWarrantyMonths() {
        return warrantyMonths;
    }

    public void setWarrantyMonths(Integer warrantyMonths) {
        this.warrantyMonths = warrantyMonths;
    }

    public Boolean getClearWarranty() {
        return clearWarranty;
    }

    public void setClearWarranty(Boolean clearWarranty) {
        this.clearWarranty = clearWarranty;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public String getPartNumber() {
        return partNumber;
    }

    public void setPartNumber(String partNumber) {
        this.partNumber = partNumber;
    }

    public String getManufacturer() {
        return manufacturer;
    }

    public void setManufacturer(String manufacturer) {
        this.manufacturer = manufacturer;
    }

    public String getPackageType() {
        return packageType;
    }

    public void setPackageType(String packageType) {
        this.packageType = packageType;
    }

    public String getDatasheetUrl() {
        return datasheetUrl;
    }

    public void setDatasheetUrl(String datasheetUrl) {
        this.datasheetUrl = datasheetUrl;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public Integer getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Integer categoryId) {
        this.categoryId = categoryId;
    }

    public Integer getMinOrderQty() {
        return minOrderQty;
    }

    public void setMinOrderQty(Integer minOrderQty) {
        this.minOrderQty = minOrderQty;
    }

    public List<ProductAttributeDTO> getAttributes() {
        return attributes;
    }

    public void setAttributes(List<ProductAttributeDTO> attributes) {
        this.attributes = attributes;
    }

    public List<PriceTierDTO> getPriceTiers() {
        return priceTiers;
    }

    public void setPriceTiers(List<PriceTierDTO> priceTiers) {
        this.priceTiers = priceTiers;
    }
}
