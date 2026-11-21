package Interface;

import DTO.AdminProductDTO;
import DTO.AdminProductPageDTO;
import DTO.AdminProductRequestDTO;
import org.springframework.web.multipart.MultipartFile;

public interface AdminProductService {
    AdminProductPageDTO getProducts(int page, int size, String keyword, Integer categoryId);

    AdminProductDTO getProductDetail(int id);

    AdminProductDTO createProduct(AdminProductRequestDTO data, MultipartFile[] images);

    AdminProductDTO updateProduct(int id, AdminProductRequestDTO data, MultipartFile[] images);

    void hideProduct(int id);

    void deleteImage(int productId, int imageId);
}
