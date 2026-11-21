package DTO;

import java.util.List;

// Dữ liệu cho bộ lọc của một danh mục
public class CategoryFiltersDTO {
    private List<FilterValueDTO> manufacturers;
    private PriceRangeDTO priceRange;
    private List<AttributeFilterDTO> attributes;

    public CategoryFiltersDTO(List<FilterValueDTO> manufacturers, PriceRangeDTO priceRange, List<AttributeFilterDTO> attributes) {
        this.manufacturers = manufacturers;
        this.priceRange = priceRange;
        this.attributes = attributes;
    }

    public List<FilterValueDTO> getManufacturers() {
        return manufacturers;
    }

    public void setManufacturers(List<FilterValueDTO> manufacturers) {
        this.manufacturers = manufacturers;
    }

    public PriceRangeDTO getPriceRange() {
        return priceRange;
    }

    public void setPriceRange(PriceRangeDTO priceRange) {
        this.priceRange = priceRange;
    }

    public List<AttributeFilterDTO> getAttributes() {
        return attributes;
    }

    public void setAttributes(List<AttributeFilterDTO> attributes) {
        this.attributes = attributes;
    }
}
