package Mapper;

import DTO.CategoryRefDTO;
import DTO.ProductAttributeDTO;
import DTO.ProductDetailDTO;
import DTO.ProductImageDTO;
import DTO.ProductListItemDTO;
import Model.Category;
import Model.Images;
import Model.ProductAttribute;
import Model.Products;
import Interface.SettingsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

// Chuyển entity sản phẩm sang DTO cho các API công khai
@Component
public class ProductCatalogMapper {
    @Autowired
    private SettingsService settingsService;

    // Tính trạng thái tồn kho từ số lượng
    public String toStockStatus(int quantity) {
        if (quantity <= 0) {
            return "OUT_OF_STOCK";
        }
        if (quantity <= settingsService.getLowStockThreshold()) {
            return "LOW_STOCK";
        }
        return "IN_STOCK";
    }

    public CategoryRefDTO toCategoryRef(Category category) {
        if (category == null) {
            return null;
        }
        return new CategoryRefDTO(category.getCategory_id(), category.getCategory_name());
    }

    public ProductListItemDTO toListItemDTO(Products product, String thumbnail) {
        ProductListItemDTO dto = new ProductListItemDTO();
        dto.setId(product.getProduct_id());
        dto.setSku(product.getSku());
        dto.setName(product.getProduct_name());
        dto.setPartNumber(product.getPart_number());
        dto.setManufacturer(product.getManufacturer());
        dto.setPrice(product.getProduct_price());
        dto.setStockStatus(toStockStatus(product.getQuantity()));
        dto.setThumbnail(thumbnail);
        dto.setCategory(toCategoryRef(product.getCategory()));
        return dto;
    }

    public ProductDetailDTO toDetailDTO(Products product, List<Images> images,
                                        List<ProductAttribute> attributes, List<CategoryRefDTO> breadcrumb) {
        ProductDetailDTO dto = new ProductDetailDTO();
        dto.setId(product.getProduct_id());
        dto.setSku(product.getSku());
        dto.setName(product.getProduct_name());
        dto.setPartNumber(product.getPart_number());
        dto.setManufacturer(product.getManufacturer());
        dto.setPackageType(product.getPackage_type());
        dto.setDatasheetUrl(product.getDatasheet_url());
        dto.setDescription(product.getDescription());
        dto.setPrice(product.getProduct_price());
        dto.setQuantity(product.getQuantity());
        dto.setStockStatus(toStockStatus(product.getQuantity()));
        dto.setMinOrderQty(product.getMin_order_qty());
        dto.setImages(toImageDTOs(images));
        dto.setAttributes(toAttributeDTOs(attributes));
        dto.setCategory(toCategoryRef(product.getCategory()));
        dto.setBreadcrumb(breadcrumb);
        return dto;
    }

    private List<ProductImageDTO> toImageDTOs(List<Images> images) {
        List<ProductImageDTO> result = new ArrayList<>();
        for (Images image : images) {
            result.add(new ProductImageDTO(image.getImage_id(), image.getImg_url()));
        }
        return result;
    }

    private List<ProductAttributeDTO> toAttributeDTOs(List<ProductAttribute> attributes) {
        List<ProductAttributeDTO> result = new ArrayList<>();
        for (ProductAttribute attribute : attributes) {
            result.add(new ProductAttributeDTO(attribute.getAttr_name(), attribute.getAttr_value(), attribute.getUnit()));
        }
        return result;
    }
}
