package Mapper;

import DTO.AdminCategoryRefDTO;
import DTO.AdminImageDTO;
import DTO.AdminProductDTO;
import DTO.ProductAttributeDTO;
import Model.Category;
import Model.Images;
import Model.ProductAttribute;
import Model.Products;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class AdminProductMapper {

    // Chuyển sản phẩm kèm ảnh và thông số sang DTO cho admin
    public AdminProductDTO toDTO(Products product, List<Images> images, List<ProductAttribute> attributes) {
        AdminProductDTO dto = new AdminProductDTO();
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
        dto.setMinOrderQty(product.getMin_order_qty());
        dto.setWarrantyMonths(product.getWarrantyMonths());
        dto.setIsActive(product.isIs_active());
        dto.setCategory(toCategoryRef(product.getCategory()));
        dto.setImages(toImageList(images));
        dto.setAttributes(toAttributeList(attributes));
        if (images.size() > 0) {
            dto.setThumbnail(images.get(0).getImg_url());
        }
        return dto;
    }

    private AdminCategoryRefDTO toCategoryRef(Category category) {
        if (category == null) {
            return null;
        }
        AdminCategoryRefDTO ref = new AdminCategoryRefDTO();
        ref.setId(category.getCategory_id());
        ref.setName(category.getCategory_name());
        return ref;
    }

    private List<AdminImageDTO> toImageList(List<Images> images) {
        List<AdminImageDTO> result = new ArrayList<>();
        for (Images image : images) {
            AdminImageDTO dto = new AdminImageDTO();
            dto.setId(image.getImage_id());
            dto.setUrl(image.getImg_url());
            result.add(dto);
        }
        return result;
    }

    private List<ProductAttributeDTO> toAttributeList(List<ProductAttribute> attributes) {
        List<ProductAttributeDTO> result = new ArrayList<>();
        for (ProductAttribute attribute : attributes) {
            ProductAttributeDTO dto = new ProductAttributeDTO();
            dto.setName(attribute.getAttr_name());
            dto.setValue(attribute.getAttr_value());
            dto.setUnit(attribute.getUnit());
            result.add(dto);
        }
        return result;
    }
}
