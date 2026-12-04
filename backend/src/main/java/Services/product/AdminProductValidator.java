package Services.product;

import Util.InputRules;
import DTO.AdminProductRequestDTO;
import DTO.PriceTierDTO;
import DTO.ProductAttributeDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

// Kiểm tra dữ liệu sản phẩm do admin gửi lên (viết tay, không dùng Bean Validation)
@Component
public class AdminProductValidator {
    public static final int MAX_IMAGES = 8;
    private static final long MAX_IMAGE_SIZE = 5L * 1024 * 1024;

    // Khi tạo mới: các trường bắt buộc phải có, sau đó kiểm tra giá trị từng trường
    public void validateForCreate(AdminProductRequestDTO data) {
        if (data == null) {
            throw new AppException(ErrorCode.PRODUCT_DATA_REQUIRED);
        }
        if (data.getName() == null) {
            throw new AppException(ErrorCode.PRODUCT_NAME_INVALID);
        }
        if (data.getSku() == null) {
            throw new AppException(ErrorCode.PRODUCT_SKU_REQUIRED);
        }
        if (data.getPrice() == null) {
            throw new AppException(ErrorCode.PRODUCT_PRICE_INVALID);
        }
        if (data.getQuantity() == null) {
            throw new AppException(ErrorCode.PRODUCT_QUANTITY_INVALID);
        }
        if (data.getCategoryId() == null) {
            throw new AppException(ErrorCode.CATEGORY_NOT_EXISTED);
        }
        validateSentFields(data);
    }

    // Khi sửa: chỉ kiểm tra những trường có gửi lên
    public void validateSentFields(AdminProductRequestDTO data) {
        if (data == null) {
            throw new AppException(ErrorCode.PRODUCT_DATA_REQUIRED);
        }
        validateName(data.getName());
        validateSku(data.getSku());
        validateNumbers(data);
        validateTexts(data);
        validateDatasheet(data.getDatasheetUrl());
        validateAttributes(data.getAttributes());
        validatePriceTiers(data.getPriceTiers());
    }

    private void validateName(String name) {
        if (name == null) {
            return;
        }
        if (name.trim().isEmpty() || name.trim().length() > 255) {
            throw new AppException(ErrorCode.PRODUCT_NAME_INVALID);
        }
    }

    private void validateSku(String sku) {
        if (sku == null) {
            return;
        }
        if (sku.trim().isEmpty() || sku.trim().length() > 64) {
            throw new AppException(ErrorCode.PRODUCT_SKU_REQUIRED, "SKU là bắt buộc và tối đa 64 ký tự");
        }
    }

    private void validateNumbers(AdminProductRequestDTO data) {
        BigDecimal price = data.getPrice();
        if (price != null && price.compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(ErrorCode.PRODUCT_PRICE_INVALID);
        }
        if (price != null) {
            InputRules.requireMoney(price, "Giá bán");
        }
        if (data.getQuantity() != null && (data.getQuantity() < 0 || data.getQuantity() > InputRules.MAX_STOCK)) {
            throw new AppException(ErrorCode.PRODUCT_QUANTITY_INVALID);
        }
        if (data.getMinOrderQty() != null && (data.getMinOrderQty() < 1 || data.getMinOrderQty() > InputRules.MAX_SALE_QUANTITY)) {
            throw new AppException(ErrorCode.PRODUCT_MIN_ORDER_INVALID);
        }
        if (data.getWarrantyMonths() != null && (data.getWarrantyMonths() < 0 || data.getWarrantyMonths() > 120)) {
            throw new AppException(ErrorCode.PRODUCT_WARRANTY_INVALID);
        }
    }

    private void validateTexts(AdminProductRequestDTO data) {
        InputRules.optionalText(data.getPartNumber(), "Mã nhà sản xuất", 100);
        InputRules.optionalText(data.getManufacturer(), "Hãng sản xuất", 100);
        InputRules.optionalText(data.getPackageType(), "Kiểu đóng gói", 50);
        InputRules.optionalText(data.getDescription(), "Mô tả", InputRules.MAX_LINE_TEXT);
    }

    private void validateDatasheet(String url) {
        if (url == null || url.isEmpty()) {
            return;
        }
        boolean validStart = url.startsWith("http://") || url.startsWith("https://");
        if (!validStart || url.length() > 500) {
            throw new AppException(ErrorCode.PRODUCT_DATASHEET_INVALID);
        }
    }

    // Tên thông số không được rỗng và không được trùng nhau trong cùng một sản phẩm
    private void validateAttributes(List<ProductAttributeDTO> attributes) {
        if (attributes == null) {
            return;
        }
        List<String> usedNames = new ArrayList<>();
        for (ProductAttributeDTO attribute : attributes) {
            validateOneAttribute(attribute);
            String key = attribute.getName().trim().toLowerCase();
            if (usedNames.contains(key)) {
                throw new AppException(ErrorCode.PRODUCT_ATTRIBUTE_INVALID,
                        "Tên thông số bị trùng: " + attribute.getName());
            }
            usedNames.add(key);
        }
    }

    private void validateOneAttribute(ProductAttributeDTO attribute) {
        String message = "Thông số cần có tên (tối đa 80 ký tự), giá trị (tối đa 120) và đơn vị tối đa 20 ký tự";
        if (attribute == null || attribute.getName() == null || attribute.getValue() == null) {
            throw new AppException(ErrorCode.PRODUCT_ATTRIBUTE_INVALID, message);
        }
        boolean emptyText = attribute.getName().trim().isEmpty() || attribute.getValue().trim().isEmpty();
        boolean tooLong = attribute.getName().trim().length() > 80 || attribute.getValue().trim().length() > 120;
        if (attribute.getUnit() != null && attribute.getUnit().length() > 20) {
            tooLong = true;
        }
        if (emptyText || tooLong) {
            throw new AppException(ErrorCode.PRODUCT_ATTRIBUTE_INVALID, message);
        }
    }

    // Bậc giá: minQty >= 2, giá > 0, minQty không trùng, minQty tăng thì giá phải giảm
    private void validatePriceTiers(List<PriceTierDTO> tiers) {
        if (tiers == null) {
            return;
        }
        List<PriceTierDTO> sorted = new ArrayList<>(tiers);
        sorted.sort(Comparator.comparingInt(PriceTierDTO::getMinQty));
        PriceTierDTO previous = null;
        for (PriceTierDTO tier : sorted) {
            if (tier == null || tier.getMinQty() < 2 || tier.getUnitPrice() == null
                    || tier.getUnitPrice().compareTo(BigDecimal.ZERO) <= 0) {
                throw new AppException(ErrorCode.PRICE_TIER_INVALID);
            }
            InputRules.requirePositiveMoney(tier.getUnitPrice(), "Giá theo số lượng");
            if (previous != null && !isNextTierValid(previous, tier)) {
                throw new AppException(ErrorCode.PRICE_TIER_INVALID, "Bậc giá bị trùng số lượng hoặc giá không giảm dần");
            }
            previous = tier;
        }
    }

    private boolean isNextTierValid(PriceTierDTO previous, PriceTierDTO next) {
        boolean differentQty = next.getMinQty() != previous.getMinQty();
        boolean cheaper = next.getUnitPrice().compareTo(previous.getUnitPrice()) < 0;
        return differentQty && cheaper;
    }

    // Giá của mọi bậc phải nhỏ hơn giá gốc
    public void checkTiersBelowBasePrice(List<PriceTierDTO> tiers, BigDecimal basePrice) {
        if (tiers == null) {
            return;
        }
        for (PriceTierDTO tier : tiers) {
            if (tier.getUnitPrice().compareTo(basePrice) >= 0) {
                throw new AppException(ErrorCode.PRICE_TIER_INVALID, "Giá bậc phải nhỏ hơn giá gốc");
            }
        }
    }

    // Bỏ các phần file rỗng (trình duyệt hoặc Postman có thể gửi phần images trống)
    public List<MultipartFile> keepRealFiles(MultipartFile[] files) {
        List<MultipartFile> result = new ArrayList<>();
        if (files == null) {
            return result;
        }
        for (MultipartFile file : files) {
            if (file != null && !file.isEmpty()) {
                result.add(file);
            }
        }
        return result;
    }

    // Kiểm tra từng file: loại jpg/png/webp và dung lượng tối đa 5MB
    public void validateImageFiles(List<MultipartFile> files) {
        if (files.size() > MAX_IMAGES) {
            throw new AppException(ErrorCode.PRODUCT_IMAGE_INVALID, "Tối đa " + MAX_IMAGES + " ảnh");
        }
        for (MultipartFile file : files) {
            if (file.getSize() > MAX_IMAGE_SIZE) {
                throw new AppException(ErrorCode.PRODUCT_IMAGE_INVALID,
                        "Ảnh " + file.getOriginalFilename() + " vượt quá 5MB");
            }
            if (!isAllowedImageType(file)) {
                throw new AppException(ErrorCode.PRODUCT_IMAGE_INVALID,
                        "Ảnh " + file.getOriginalFilename() + " phải là jpg, png hoặc webp");
            }
        }
    }

    private boolean isAllowedImageType(MultipartFile file) {
        String type = file.getContentType();
        String name = file.getOriginalFilename();
        if (type == null || name == null) {
            return false;
        }
        String lowerName = name.toLowerCase();
        boolean typeOk = type.equals("image/jpeg") || type.equals("image/png") || type.equals("image/webp");
        boolean nameOk = lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")
                || lowerName.endsWith(".png") || lowerName.endsWith(".webp");
        return typeOk && nameOk;
    }
}
