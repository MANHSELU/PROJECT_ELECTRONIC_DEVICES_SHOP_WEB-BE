package Interface;

import DTO.ProductDetailDTO;
import DTO.ProductListItemDTO;
import DTO.ProductPageDTO;
import DTO.ProductSearchDTO;

import java.util.List;

// Các API công khai (chỉ đọc) của sản phẩm
public interface ProductCatalogService {
    ProductPageDTO searchProducts(ProductSearchDTO search);

    ProductDetailDTO getProductDetail(int productId);

    List<ProductListItemDTO> getTopProducts();
}
