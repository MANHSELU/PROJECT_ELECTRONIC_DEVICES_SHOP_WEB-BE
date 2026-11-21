package DTO;

import java.math.BigDecimal;

// Một dòng sản phẩm trong danh sách (trang danh sách và sản phẩm nổi bật)
public class ProductListItemDTO {
    private int id;
    private String sku;
    private String name;
    private String partNumber;
    private String manufacturer;
    private BigDecimal price;
    private String stockStatus;
    private String thumbnail;
    private CategoryRefDTO category;

    public ProductListItemDTO() {
    }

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

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public String getStockStatus() {
        return stockStatus;
    }

    public void setStockStatus(String stockStatus) {
        this.stockStatus = stockStatus;
    }

    public String getThumbnail() {
        return thumbnail;
    }

    public void setThumbnail(String thumbnail) {
        this.thumbnail = thumbnail;
    }

    public CategoryRefDTO getCategory() {
        return category;
    }

    public void setCategory(CategoryRefDTO category) {
        this.category = category;
    }
}
