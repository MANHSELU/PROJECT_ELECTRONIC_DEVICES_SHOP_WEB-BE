package Mapper;

import DTO.CartDTO;
import DTO.CartItemDTO;
import Model.Images;
import Model.PriceTier;
import Model.Products;
import Model.Shopping_Cart;
import Util.PriceCalculator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class CartMapper {
    @Autowired
    private PriceTierMapper priceTierMapper;

    // Đổi một dòng giỏ hàng sang DTO, giá áp dụng tính theo bậc giá và số lượng hiện tại
    public CartItemDTO toCartItemDTO(Shopping_Cart cart, List<PriceTier> tiers) {
        Products product = cart.getProducts();
        CartItemDTO dto = new CartItemDTO();
        dto.setCartItemId(cart.getCart_id());
        dto.setProductId(product.getProduct_id());
        dto.setName(product.getProduct_name());
        BigDecimal unitPrice = PriceCalculator.getUnitPrice(product.getProduct_price(), cart.getQuantity(), tiers);
        dto.setUnitPrice(unitPrice);
        dto.setThumbnail(getThumbnail(product));
        dto.setQuantity(cart.getQuantity());
        dto.setLineTotal(unitPrice.multiply(BigDecimal.valueOf(cart.getQuantity())));
        dto.setMinOrderQty(product.getMin_order_qty());
        dto.setPriceTiers(priceTierMapper.toDTOList(tiers));
        dto.setStockQuantity(product.getQuantity());
        dto.setAvailable(product.getQuantity() > 0);
        return dto;
    }

    // Lấy ảnh đầu tiên của sản phẩm, không có ảnh thì trả về null
    private String getThumbnail(Products product) {
        List<Images> images = product.getImages();
        if (images == null || images.isEmpty()) {
            return null;
        }
        return images.get(0).getImg_url();
    }

    // Gộp các dòng thành giỏ hàng kèm tổng tiền và tổng số lượng
    public CartDTO toCartDTO(List<CartItemDTO> items) {
        BigDecimal totalPrice = BigDecimal.ZERO;
        int totalItems = 0;
        for (CartItemDTO item : items) {
            totalPrice = totalPrice.add(item.getLineTotal());
            totalItems = totalItems + item.getQuantity();
        }
        CartDTO cartDTO = new CartDTO();
        cartDTO.setItems(items);
        cartDTO.setTotalPrice(totalPrice);
        cartDTO.setTotalItems(totalItems);
        return cartDTO;
    }
}
