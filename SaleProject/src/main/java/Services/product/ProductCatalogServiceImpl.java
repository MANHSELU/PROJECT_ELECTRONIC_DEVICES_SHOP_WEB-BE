package Services.product;

import DTO.CategoryRefDTO;
import DTO.ProductDetailDTO;
import DTO.ProductListItemDTO;
import DTO.ProductPageDTO;
import DTO.ProductSearchDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.ProductCatalogService;
import Mapper.ProductCatalogMapper;
import Model.Category;
import Model.Images;
import Model.Products;
import Repository.product.ProductCatalogRepository;
import Repository.product.ProductRepository;
import Util.ProductSpecs;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ProductCatalogServiceImpl implements ProductCatalogService {
    private static final int MAX_PAGE_SIZE = 48;
    private static final int TOP_PRODUCT_LIMIT = 8;

    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private ProductCatalogRepository productCatalogRepository;
    @Autowired
    private ProductCatalogMapper productCatalogMapper;
    @Autowired
    private CategoryIdCollector categoryIdCollector;

    @Override
    @Transactional(readOnly = true)
    public ProductPageDTO searchProducts(ProductSearchDTO search) {
        // Kiểm tra tham số ở đầu hàm
        validatePaging(search);
        Sort sort = createSort(search.getSort());

        // Danh mục được chọn thì lấy luôn các danh mục con
        List<Integer> categoryIds = null;
        if (search.getCategoryId() != null) {
            categoryIds = categoryIdCollector.collectWithDescendants(search.getCategoryId());
        }

        // Truy vấn một trang sản phẩm theo điều kiện lọc
        Pageable pageable = PageRequest.of(search.getPage(), search.getSize(), sort);
        Page<Products> page = productRepository.findAll(ProductSpecs.search(search, categoryIds), pageable);

        List<ProductListItemDTO> content = toListItems(page.getContent());
        return new ProductPageDTO(content, search.getPage(), search.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDetailDTO getProductDetail(int productId) {
        Products product = productRepository.findById(productId).orElse(null);
        if (product == null || !product.isIs_active()) {
            throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
        }
        List<Integer> ids = new ArrayList<>();
        ids.add(productId);
        List<Images> images = productCatalogRepository.findImagesOfProducts(ids);
        return productCatalogMapper.toDetailDTO(product, images,
                productCatalogRepository.findAttributesOfProduct(productId),
                createBreadcrumb(product.getCategory()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductListItemDTO> getTopProducts() {
        // Bán chạy nhất trước, bằng nhau thì mới nhất trước
        Sort sort = Sort.by(Sort.Order.desc("sold_count"), Sort.Order.desc("created_at"));
        Pageable pageable = PageRequest.of(0, TOP_PRODUCT_LIMIT, sort);
        Page<Products> page = productRepository.findAll(ProductSpecs.activeOnly(), pageable);
        return toListItems(page.getContent());
    }

    private void validatePaging(ProductSearchDTO search) {
        if (search.getPage() < 0) {
            throw new AppException(ErrorCode.INVALID_PAGE);
        }
        if (search.getSize() < 1 || search.getSize() > MAX_PAGE_SIZE) {
            throw new AppException(ErrorCode.INVALID_PAGE_SIZE);
        }
    }

    // Đổi giá trị sort của người dùng thành Sort của Spring
    private Sort createSort(String sortName) {
        Sort.Order byId = Sort.Order.desc("product_id");
        if (sortName == null || sortName.equals("newest")) {
            return Sort.by(Sort.Order.desc("created_at"), byId);
        }
        if (sortName.equals("price_asc")) {
            return Sort.by(Sort.Order.asc("product_price"), byId);
        }
        if (sortName.equals("price_desc")) {
            return Sort.by(Sort.Order.desc("product_price"), byId);
        }
        if (sortName.equals("name_asc")) {
            return Sort.by(Sort.Order.asc("product_name"), byId);
        }
        if (sortName.equals("name_desc")) {
            return Sort.by(Sort.Order.desc("product_name"), byId);
        }
        if (sortName.equals("best_selling")) {
            return Sort.by(Sort.Order.desc("sold_count"), Sort.Order.desc("created_at"), byId);
        }
        throw new AppException(ErrorCode.INVALID_SORT);
    }

    // Chuyển danh sách sản phẩm sang DTO, ảnh đại diện lấy một lần cho cả trang
    private List<ProductListItemDTO> toListItems(List<Products> products) {
        Map<Integer, String> thumbnails = loadThumbnails(products);
        List<ProductListItemDTO> result = new ArrayList<>();
        for (Products product : products) {
            String thumbnail = thumbnails.get(product.getProduct_id());
            result.add(productCatalogMapper.toListItemDTO(product, thumbnail));
        }
        return result;
    }

    private Map<Integer, String> loadThumbnails(List<Products> products) {
        Map<Integer, String> thumbnails = new HashMap<>();
        if (products.isEmpty()) {
            return thumbnails;
        }
        List<Integer> ids = new ArrayList<>();
        for (Products product : products) {
            ids.add(product.getProduct_id());
        }
        // Ảnh đã sắp theo id tăng dần nên ảnh đầu tiên gặp là ảnh đại diện
        List<Images> images = productCatalogRepository.findImagesOfProducts(ids);
        for (Images image : images) {
            int productId = image.getProducts().getProduct_id();
            if (!thumbnails.containsKey(productId)) {
                thumbnails.put(productId, image.getImg_url());
            }
        }
        return thumbnails;
    }

    // Đường dẫn từ danh mục gốc đến danh mục của sản phẩm
    private List<CategoryRefDTO> createBreadcrumb(Category category) {
        List<CategoryRefDTO> breadcrumb = new ArrayList<>();
        Category current = category;
        while (current != null) {
            breadcrumb.add(0, productCatalogMapper.toCategoryRef(current));
            current = current.getParent();
        }
        return breadcrumb;
    }
}
