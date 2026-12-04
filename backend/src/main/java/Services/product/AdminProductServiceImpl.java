package Services.product;

import Util.InputRules;
import DTO.AdminProductDTO;
import DTO.AdminProductPageDTO;
import DTO.AdminProductRequestDTO;
import DTO.PriceTierDTO;
import DTO.ProductAttributeDTO;
import DTO.StockAdjustDTO;
import DTO.StockMovementDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.AdminProductService;
import Interface.ImageService;
import Interface.StockLedgerService;
import Mapper.AdminProductMapper;
import Mapper.PriceTierMapper;
import Mapper.StockMovementMapper;
import Model.Category;
import Model.Images;
import Model.PriceTier;
import Model.ProductAttribute;
import Model.Products;
import Model.StockMovement;
import Repository.category.CategoryRepository;
import Repository.product.ImgRepository;
import Repository.product.PriceTierRepository;
import Repository.product.ProductAttributeRepository;
import Repository.product.ProductRepository;
import Repository.product.StockMovementRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;

@Service
public class AdminProductServiceImpl implements AdminProductService {
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private ProductAttributeRepository attributeRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private ImgRepository imgRepository;
    @Autowired
    private ImageService imageService;
    @Autowired
    private AdminProductValidator validator;
    @Autowired
    private AdminProductMapper mapper;
    @Autowired
    private PriceTierRepository priceTierRepository;
    @Autowired
    private PriceTierMapper priceTierMapper;
    @Autowired
    private StockLedgerService stockLedgerService;
    @Autowired
    private StockMovementRepository stockMovementRepository;
    @Autowired
    private StockMovementMapper stockMovementMapper;

    @Override
    @Transactional(readOnly = true)
    public AdminProductPageDTO getProducts(int page, int size, String keyword, Integer categoryId) {
        // Kiểm tra tham số phân trang
        if (page < 0 || size < 1 || size > 100) {
            throw new AppException(ErrorCode.PRODUCT_PAGING_INVALID);
        }
        String searchText = "";
        if (keyword != null) {
            searchText = keyword.trim();
        }
        int searchCategory = 0;
        if (categoryId != null) {
            searchCategory = categoryId;
        }
        // Lấy một trang sản phẩm (gồm cả sản phẩm đã ẩn), mới nhất trước
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "product_id"));
        Page<Products> result = productRepository.searchForAdmin(searchText, searchCategory, pageable);
        List<AdminProductDTO> content = new ArrayList<>();
        for (Products product : result.getContent()) {
            content.add(buildDTO(product));
        }
        return new AdminProductPageDTO(content, page, size, result.getTotalElements(), result.getTotalPages());
    }

    @Override
    @Transactional(readOnly = true)
    public AdminProductDTO getProductDetail(int id) {
        // Lấy chi tiết sản phẩm, kể cả sản phẩm đang ẩn
        Products product = findProduct(id);
        return buildDTO(product);
    }

    @Override
    @Transactional
    public AdminProductDTO createProduct(AdminProductRequestDTO data, MultipartFile[] images, String actorEmail) {
        // Kiểm tra dữ liệu và ảnh trước khi ghi gì vào database
        validator.validateForCreate(data);
        List<MultipartFile> files = validator.keepRealFiles(images);
        if (files.size() < 1) {
            throw new AppException(ErrorCode.PRODUCT_IMAGE_INVALID, "Cần tải lên ít nhất 1 ảnh");
        }
        validator.validateImageFiles(files);
        Category category = findCategory(data.getCategoryId());
        if (productRepository.existsBySku(data.getSku().trim())) {
            throw new AppException(ErrorCode.PRODUCT_SKU_DUPLICATED);
        }
        Products product = new Products();
        applySentFields(product, data, category);
        product.setQuantity(data.getQuantity());
        validator.checkTiersBelowBasePrice(data.getPriceTiers(), product.getProduct_price());
        productRepository.save(product);
        stockLedgerService.recordInitialStock(product, actorEmail);
        saveAttributes(product, data.getAttributes());
        saveTiers(product, data.getPriceTiers());
        imageService.uploadImagesOrFail(toArray(files), product);
        return buildDTO(product);
    }

    @Override
    @Transactional
    public AdminProductDTO updateProduct(int id, AdminProductRequestDTO data, MultipartFile[] images, boolean isAdmin) {
        if (!isAdmin) {
            checkFieldsAllowedForSale(data);
        }
        validator.validateSentFields(data);
        Products product = findProduct(id);
        List<MultipartFile> files = validator.keepRealFiles(images);
        validator.validateImageFiles(files);
        int oldImageCount = imgRepository.FindByProductId(id).size();
        if (oldImageCount + files.size() > AdminProductValidator.MAX_IMAGES) {
            throw new AppException(ErrorCode.PRODUCT_IMAGE_INVALID, "Một sản phẩm tối đa 8 ảnh");
        }
        Category category = null;
        if (data.getCategoryId() != null) {
            category = findCategory(data.getCategoryId());
        }
        checkSkuOnUpdate(product, data.getSku());
        // Chỉ sửa trường có gửi lên; gửi attributes thì thay toàn bộ thông số
        applySentFields(product, data, category);
        validator.checkTiersBelowBasePrice(data.getPriceTiers(), product.getProduct_price());
        productRepository.save(product);
        if (data.getAttributes() != null) {
            replaceAttributes(product, data.getAttributes());
        }
        if (data.getPriceTiers() != null) {
            replaceTiers(product, data.getPriceTiers());
        }
        if (files.size() > 0) {
            imageService.uploadImagesOrFail(toArray(files), product);
        }
        return buildDTO(product);
    }

    @Override
    @Transactional
    public void hideProduct(int id) {
        // Xóa mềm: chỉ đặt is_active = false
        Products product = findProduct(id);
        product.setIs_active(false);
        productRepository.save(product);
    }

    @Override
    @Transactional
    public void deleteImage(int productId, int imageId) {
        // Ảnh phải thuộc sản phẩm này và không được là ảnh cuối cùng
        findProduct(productId);
        Images image = imgRepository.findById(imageId).orElse(null);
        if (image == null || image.getProducts() == null || image.getProducts().getProduct_id() != productId) {
            throw new AppException(ErrorCode.PRODUCT_IMAGE_NOT_FOUND);
        }
        if (imgRepository.FindByProductId(productId).size() <= 1) {
            throw new AppException(ErrorCode.PRODUCT_LAST_IMAGE);
        }
        String publicId = image.getPublic_image_url();
        imgRepository.delete(image);
        imageService.deleteFromCloudinary(publicId);
    }

    @Override
    @Transactional
    public StockMovementDTO adjustStock(int id, StockAdjustDTO request, String actorEmail) {
        Products product = findProduct(id);
        if (request == null || request.getReason() == null || request.getReason().trim().isEmpty()) {
            throw new AppException(ErrorCode.STOCK_ADJUST_REASON_REQUIRED);
        }
        if (request.getQuantityChange() == null || request.getQuantityChange() == 0) {
            throw new AppException(ErrorCode.STOCK_CHANGE_INVALID);
        }
        int change = request.getQuantityChange();
        String reason = InputRules.requireText(request.getReason(), "Lý do", 1, 500);
        if (change > InputRules.MAX_STOCK - product.getQuantity()) {
            throw new AppException(ErrorCode.INPUT_INVALID, "Tồn kho tối đa " + InputRules.MAX_STOCK);
        }
        if (change > 0) {
            stockLedgerService.increase(product, change, StockMovement.Type.ADJUSTMENT, "PRODUCT", id, actorEmail, reason);
        } else {
            boolean taken = stockLedgerService.decrease(product, -change, StockMovement.Type.ADJUSTMENT, "PRODUCT", id,
                    actorEmail, reason);
            if (!taken) {
                throw new AppException(ErrorCode.STOCK_ADJUST_NEGATIVE);
            }
        }
        Page<StockMovement> latest = stockMovementRepository.findPageOfProduct(id, PageRequest.of(0, 1));
        return stockMovementMapper.toDTO(latest.getContent().get(0));
    }

    private void checkFieldsAllowedForSale(AdminProductRequestDTO data) {
        if (data == null) {
            return;
        }
        if (data.getPrice() != null || data.getPriceTiers() != null || data.getIsActive() != null) {
            throw new AppException(ErrorCode.PRODUCT_FIELD_FORBIDDEN);
        }
        if (data.getCategoryId() != null || data.getSku() != null) {
            throw new AppException(ErrorCode.PRODUCT_FIELD_FORBIDDEN);
        }
    }

    private Products findProduct(int id) {
        Products product = productRepository.FindById(id);
        if (product == null) {
            throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
        }
        return product;
    }

    private Category findCategory(int categoryId) {
        Category category = categoryRepository.FindById(categoryId);
        if (category == null) {
            throw new AppException(ErrorCode.CATEGORY_NOT_EXISTED);
        }
        return category;
    }

    // Khi sửa: nếu đổi SKU thì SKU mới không được trùng sản phẩm khác
    private void checkSkuOnUpdate(Products product, String newSku) {
        if (newSku == null) {
            return;
        }
        if (productRepository.existsSkuOfOtherProduct(newSku.trim(), product.getProduct_id())) {
            throw new AppException(ErrorCode.PRODUCT_SKU_DUPLICATED);
        }
    }

    // Gán các trường có gửi lên (khác null) vào sản phẩm
    private void applySentFields(Products product, AdminProductRequestDTO data, Category category) {
        if (data.getName() != null) {
            product.setProduct_name(data.getName().trim());
        }
        if (data.getSku() != null) {
            product.setSku(data.getSku().trim());
        }
        if (data.getPartNumber() != null) {
            product.setPart_number(data.getPartNumber());
        }
        if (data.getManufacturer() != null) {
            product.setManufacturer(data.getManufacturer());
        }
        if (data.getPackageType() != null) {
            product.setPackage_type(data.getPackageType());
        }
        if (data.getDatasheetUrl() != null) {
            product.setDatasheet_url(data.getDatasheetUrl());
        }
        if (data.getDescription() != null) {
            product.setDescription(data.getDescription());
        }
        applySentNumbers(product, data);
        // Gửi isActive thì hiện lại hoặc ẩn sản phẩm
        if (data.getIsActive() != null) {
            product.setIs_active(data.getIsActive());
        }
        if (category != null) {
            product.setCategory(category);
        }
    }

    private void applySentNumbers(Products product, AdminProductRequestDTO data) {
        if (data.getPrice() != null) {
            product.setProduct_price(data.getPrice());
        }
        if (data.getMinOrderQty() != null) {
            product.setMin_order_qty(data.getMinOrderQty());
        }
        if (data.getWarrantyMonths() != null) {
            product.setWarrantyMonths(data.getWarrantyMonths());
        } else if (Boolean.TRUE.equals(data.getClearWarranty())) {
            product.setWarrantyMonths(null);
        }
    }

    // Xóa thông số cũ (flush để xóa trước khi thêm, tránh vướng ràng buộc trùng tên) rồi lưu danh sách mới
    private void replaceAttributes(Products product, List<ProductAttributeDTO> attributes) {
        attributeRepository.deleteByProduct(product);
        attributeRepository.flush();
        saveAttributes(product, attributes);
    }

    private void saveAttributes(Products product, List<ProductAttributeDTO> attributes) {
        if (attributes == null) {
            return;
        }
        int order = 0;
        for (ProductAttributeDTO dto : attributes) {
            ProductAttribute attribute = new ProductAttribute();
            attribute.setProduct(product);
            attribute.setAttr_name(dto.getName().trim());
            attribute.setAttr_value(dto.getValue().trim());
            attribute.setUnit(dto.getUnit());
            attribute.setSort_order(order);
            attributeRepository.save(attribute);
            order++;
        }
    }

    // Xóa bậc giá cũ (flush trước khi thêm để không vướng ràng buộc trùng) rồi lưu danh sách mới
    private void replaceTiers(Products product, List<PriceTierDTO> tiers) {
        priceTierRepository.deleteByProduct(product);
        priceTierRepository.flush();
        saveTiers(product, tiers);
    }

    private void saveTiers(Products product, List<PriceTierDTO> tiers) {
        if (tiers == null) {
            return;
        }
        for (PriceTierDTO dto : tiers) {
            PriceTier tier = new PriceTier();
            tier.setProduct(product);
            tier.setMinQty(dto.getMinQty());
            tier.setUnitPrice(dto.getUnitPrice());
            priceTierRepository.save(tier);
        }
    }

    private AdminProductDTO buildDTO(Products product) {
        List<Images> images = imgRepository.FindByProductId(product.getProduct_id());
        List<ProductAttribute> attributes = attributeRepository.findByProduct(product);
        AdminProductDTO dto = mapper.toDTO(product, images, attributes);
        dto.setPriceTiers(priceTierMapper.toDTOList(priceTierRepository.findByProductOrderByMinQtyAsc(product)));
        return dto;
    }

    private MultipartFile[] toArray(List<MultipartFile> files) {
        MultipartFile[] result = new MultipartFile[files.size()];
        for (int i = 0; i < files.size(); i++) {
            result[i] = files.get(i);
        }
        return result;
    }
}
