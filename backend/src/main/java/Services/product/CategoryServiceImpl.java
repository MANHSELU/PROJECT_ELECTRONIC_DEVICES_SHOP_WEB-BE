package Services.product;

import DTO.CategoryDTO;
import DTO.CategoryRequestDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.CategoryService;
import Mapper.CategoryMapper;
import Model.BuildSlot;
import Model.Category;
import Repository.category.CategoryRepository;
import Util.SlugUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class CategoryServiceImpl implements CategoryService {
    private static final int MAX_LEVEL = 3;

    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private CategoryMapper categoryMapper;

    @Override
    public List<CategoryDTO> getCategoryTree() {
        // Lấy hết danh mục đã sắp xếp rồi gắn con vào cha
        List<Category> categories = categoryRepository.findAllSorted();
        Map<Integer, CategoryDTO> dtoById = new HashMap<>();
        for (Category category : categories) {
            dtoById.put(category.getCategory_id(), categoryMapper.toCategoryDTO(category));
        }
        List<CategoryDTO> roots = new ArrayList<>();
        for (Category category : categories) {
            CategoryDTO dto = dtoById.get(category.getCategory_id());
            if (category.getParent() == null) {
                roots.add(dto);
            } else {
                dtoById.get(category.getParent().getCategory_id()).getChildren().add(dto);
            }
        }
        return roots;
    }

    @Override
    public CategoryDTO createCategory(CategoryRequestDTO request) {
        String name = getValidName(request.getName());
        Category category = new Category();
        category.setCategory_name(name);
        category.setSlug(createUniqueSlug(name));
        if (request.getSortOrder() != null) {
            category.setSort_order(request.getSortOrder());
        }
        if (request.getBuildSlot() != null) {
            changeBuildSlot(category, request.getBuildSlot());
        }
        // Kiểm tra cấp tối đa khi có danh mục cha
        if (request.getParentId() != null) {
            Category parent = findCategoryOrThrow(request.getParentId());
            if (getLevel(parent) + 1 > MAX_LEVEL) {
                throw new AppException(ErrorCode.CATEGORY_TOO_DEEP);
            }
            category.setParent(parent);
        }
        return categoryMapper.toCategoryDTO(categoryRepository.save(category));
    }

    @Override
    public CategoryDTO updateCategory(int id, CategoryRequestDTO request) {
        Category category = findCategoryOrThrow(id);
        if (request.getName() != null) {
            changeName(category, request.getName());
        }
        if (request.getSortOrder() != null) {
            category.setSort_order(request.getSortOrder());
        }
        if (request.getBuildSlot() != null) {
            changeBuildSlot(category, request.getBuildSlot());
        }
        if (request.isMoveToRoot()) {
            category.setParent(null);
        } else if (request.getParentId() != null) {
            changeParent(category, request.getParentId());
        }
        return categoryMapper.toCategoryDTO(categoryRepository.save(category));
    }

    @Override
    public void deleteCategory(int id) {
        Category category = findCategoryOrThrow(id);
        // Còn danh mục con hoặc sản phẩm thì không cho xóa
        if (categoryRepository.countByParent(category) > 0) {
            throw new AppException(ErrorCode.CATEGORY_HAS_CHILDREN);
        }
        if (categoryRepository.countProducts(category) > 0) {
            throw new AppException(ErrorCode.CATEGORY_HAS_PRODUCTS);
        }
        categoryRepository.delete(category);
    }

    private void changeBuildSlot(Category category, String slotText) {
        if (slotText.trim().isEmpty()) {
            category.setBuildSlot(null);
            return;
        }
        BuildSlot slot = BuildSlot.fromText(slotText);
        if (slot == null) {
            throw new AppException(ErrorCode.CATEGORY_BUILD_SLOT_INVALID);
        }
        category.setBuildSlot(slot.name());
    }

    private void changeName(Category category, String newName) {
        String name = getValidName(newName);
        if (!name.equals(category.getCategory_name())) {
            category.setCategory_name(name);
            category.setSlug(createUniqueSlug(name));
        }
    }

    private void changeParent(Category category, int parentId) {
        Category newParent = findCategoryOrThrow(parentId);
        // Không được chọn chính nó hoặc con cháu của nó làm cha
        if (isSelfOrDescendant(newParent, category)) {
            throw new AppException(ErrorCode.CATEGORY_CYCLE);
        }
        // Cấp của cha + chiều cao cây con của nó không được quá 3
        if (getLevel(newParent) + getHeight(category) > MAX_LEVEL) {
            throw new AppException(ErrorCode.CATEGORY_TOO_DEEP);
        }
        category.setParent(newParent);
    }

    private Category findCategoryOrThrow(int id) {
        Category category = categoryRepository.findById(id).orElse(null);
        if (category == null) {
            throw new AppException(ErrorCode.CATEGORY_NOT_EXISTED);
        }
        return category;
    }

    private String getValidName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new AppException(ErrorCode.CATEGORY_NAME_REQUIRED);
        }
        return name.trim();
    }

    // Tạo slug từ tên, nếu trùng thì thêm -2, -3...
    private String createUniqueSlug(String name) {
        String baseSlug = SlugUtil.toSlug(name);
        String slug = baseSlug;
        int number = 2;
        while (categoryRepository.existsBySlug(slug)) {
            slug = baseSlug + "-" + number;
            number++;
        }
        return slug;
    }

    // Cấp của danh mục: gốc = 1, con của gốc = 2...
    private int getLevel(Category category) {
        int level = 1;
        Category current = category.getParent();
        while (current != null) {
            level++;
            current = current.getParent();
        }
        return level;
    }

    // Chiều cao cây con: không có con = 1
    private int getHeight(Category category) {
        int maxChildHeight = 0;
        for (Category child : categoryRepository.findByParent(category)) {
            int childHeight = getHeight(child);
            if (childHeight > maxChildHeight) {
                maxChildHeight = childHeight;
            }
        }
        return maxChildHeight + 1;
    }

    // Đi từ node lên gốc, gặp ancestor nghĩa là node nằm trong cây của ancestor
    private boolean isSelfOrDescendant(Category node, Category ancestor) {
        Category current = node;
        while (current != null) {
            if (current.getCategory_id() == ancestor.getCategory_id()) {
                return true;
            }
            current = current.getParent();
        }
        return false;
    }
}
