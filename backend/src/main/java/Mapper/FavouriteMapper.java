package Mapper;

import DTO.FavouriteProductDTO;
import Model.Images;
import Model.Products;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class FavouriteMapper {

    // Đổi sản phẩm yêu thích sang DTO, tình trạng kho tính từ số lượng
    public FavouriteProductDTO toDTO(Products product) {
        FavouriteProductDTO dto = new FavouriteProductDTO();
        dto.setProductId(product.getProduct_id());
        dto.setSku(product.getSku());
        dto.setName(product.getProduct_name());
        dto.setPrice(product.getProduct_price());
        dto.setThumbnail(getThumbnail(product));
        if (product.getQuantity() <= 0) {
            dto.setStockStatus("OUT_OF_STOCK");
        } else {
            dto.setStockStatus("IN_STOCK");
        }
        return dto;
    }

    // Lấy ảnh đầu tiên, không có ảnh thì trả về null
    private String getThumbnail(Products product) {
        List<Images> images = product.getImages();
        if (images == null || images.isEmpty()) {
            return null;
        }
        return images.get(0).getImg_url();
    }
}
