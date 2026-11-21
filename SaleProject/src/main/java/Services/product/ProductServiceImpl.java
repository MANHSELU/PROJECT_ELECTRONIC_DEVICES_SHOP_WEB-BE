package Services.product;

import DTO.GetAllProductDTO;
import DTO.GetDetailProductDTO;
import DTO.GetTopProductDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.ProductService;
import Mapper.ProductMapper;
import Model.Products;
import Repository.category.CategoryRepository;
import Repository.product.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ProductServiceImpl implements ProductService {
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private ProductMapper productMapper;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private ImageServiceImpl imageServiceImpl;

    @Override
    public List<GetTopProductDTO> getTopProducts(){
       List<Products> products = productRepository.FindTopProductsList();
       return products.stream().map(productMapper::toTopProductDTO).toList();
    }

    @Override
    public GetDetailProductDTO getDetailProduct(int product_id) {
        Products product = productRepository.FindById(product_id);
        if (product == null) {
            throw new AppException(ErrorCode.PRODUCT_NOT_EXISTED);
        }
        return productMapper.toProductDetailDTO(product);
    }

    @Override
    public List<GetAllProductDTO> getAllProducts() {
        List<Products> products = productRepository.findAll();
        return products.stream().map(productMapper::toAllProductDTO).toList();
    }

    @Override
    public List<GetAllProductDTO> getAllProductsByCategory(int categoryId) {
        List<Products> products = productRepository.FindByCategory(categoryId);
        return products.stream().map(productMapper::toAllProductDTO).toList();
    }


}
