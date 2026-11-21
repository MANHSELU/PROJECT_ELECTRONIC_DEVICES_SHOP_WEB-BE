package Mapper;

import DTO.CreateProductDTO;
import Model.Products;
import org.springframework.stereotype.Component;

@Component
public class ProductMapper {

    public Products toProductEntity(CreateProductDTO createProductDTO){
        Products product = new Products();
        product.setProduct_name(createProductDTO.getProduct_name());
        product.setProduct_price(createProductDTO.getProduct_price());
        product.setDescription(createProductDTO.getDescription());
        product.setQuantity(createProductDTO.getQuantity());
        return product;
    }

}
