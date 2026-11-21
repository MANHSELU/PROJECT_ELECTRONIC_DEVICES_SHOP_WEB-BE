package Services.product;

import Exceptions.AppException;
import Exceptions.ErrorCode;
import Model.Category;
import Repository.category.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

// Lấy id của một danh mục cùng tất cả danh mục con cháu
@Component
public class CategoryIdCollector {
    @Autowired
    private CategoryRepository categoryRepository;

    public List<Integer> collectWithDescendants(int rootId) {
        List<Category> all = categoryRepository.findAll();
        // Kiểm tra danh mục gốc có tồn tại không
        boolean found = false;
        for (Category category : all) {
            if (category.getCategory_id() == rootId) {
                found = true;
            }
        }
        if (!found) {
            throw new AppException(ErrorCode.CATEGORY_NOT_FOUND);
        }
        // Duyệt dần xuống: id nào đã có thì tìm các con của nó
        List<Integer> ids = new ArrayList<>();
        ids.add(rootId);
        for (int i = 0; i < ids.size(); i++) {
            int parentId = ids.get(i);
            for (Category category : all) {
                if (category.getParent() != null && category.getParent().getCategory_id() == parentId) {
                    ids.add(category.getCategory_id());
                }
            }
        }
        return ids;
    }
}
