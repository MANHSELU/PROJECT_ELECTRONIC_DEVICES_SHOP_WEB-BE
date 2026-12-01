package DTO;

import java.math.BigDecimal;
import java.util.List;

public class AdminProductDTO {
    private List<PriceTierDTO> priceTiers;
    private int id;
    private String sku;
    private String name;
    private String partNumber;
    private String manufacturer;
    private String packageType;
    private String datasheetUrl;
    private String description;
    private BigDecimal price;
    private int quantity;
    private int minOrderQty;
    private Integer warrantyMonths;

    public Integer getWarrantyMonths() {
        return warrantyMonths;
    }

    public void setWarrantyMonths(Integer warrantyMonths) {
        this.warrantyMonths = warrantyMonths;
    }
    private boolean isActive;
    private String thumbnail;
    private AdminCategoryRefDTO category;
    private List<AdminImageDTO> images;
    private List<ProductAttributeDTO> attributes;

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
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

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public int getMinOrderQty() {
        return minOrderQty;
    }

    public void setMinOrderQty(int minOrderQty) {
        this.minOrderQty = minOrderQty;
    }

    public boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(boolean isActive) {
        this.isActive = isActive;
    }

    public String getThumbnail() {
        return thumbnail;
    }

    public void setThumbnail(String thumbnail) {
        this.thumbnail = thumbnail;
    }

    public AdminCategoryRefDTO getCategory() {
        return category;
    }

    public void setCategory(AdminCategoryRefDTO category) {
        this.category = category;
    }

    public List<AdminImageDTO> getImages() {
        return images;
    }

    public void setImages(List<AdminImageDTO> images) {
        this.images = images;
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
