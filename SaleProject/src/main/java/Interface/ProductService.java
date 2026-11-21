package Interface;

import DTO.GetAllProductDTO;
import DTO.GetDetailProductDTO;
import DTO.GetTopProductDTO;

import java.util.List;

public interface ProductService {
     List<GetTopProductDTO> getTopProducts();
     GetDetailProductDTO getDetailProduct(int product_id);
     List<GetAllProductDTO> getAllProducts();
     List<GetAllProductDTO> getAllProductsByCategory(int categoryId);
}
