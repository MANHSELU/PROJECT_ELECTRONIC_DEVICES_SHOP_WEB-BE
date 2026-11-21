package Interface;

import DTO.CreateProductDTO;
import org.springframework.web.multipart.MultipartFile;

public interface ProductService {
     void createProduct(CreateProductDTO createProductDTO, MultipartFile[] images);
}
