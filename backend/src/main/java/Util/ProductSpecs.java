package Util;

import DTO.ProductSearchDTO;
import Model.ProductAttribute;
import Model.Products;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

// Tạo điều kiện lọc động cho danh sách sản phẩm, viết từng bước
public class ProductSpecs {

    // Chỉ lấy sản phẩm đang hoạt động (dùng cho cả danh sách và top)
    public static Specification<Products> activeOnly() {
        return new Specification<Products>() {
            @Override
            public Predicate toPredicate(Root<Products> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                return cb.isTrue(root.<Boolean>get("is_active"));
            }
        };
    }

    // Top sản phẩm: đang hoạt động, bán chạy nhất trước
    public static Specification<Products> topProducts() {
        return new Specification<Products>() {
            @Override
            public Predicate toPredicate(Root<Products> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                applySort("best_selling", root, query, cb);
                return cb.isTrue(root.<Boolean>get("is_active"));
            }
        };
    }

    // Sắp xếp bằng Criteria API. Không dùng Sort của Spring Data vì nó hiểu dấu _ trong
    // tên thuộc tính (ví dụ created_at) là thuộc tính lồng nhau nên bị lỗi.
    public static void applySort(String sortName, Root<Products> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
        // Câu đếm tổng số dòng không được có ORDER BY
        if (query.getResultType() == Long.class || query.getResultType() == long.class) {
            return;
        }
        List<Order> orders = new ArrayList<>();
        if (sortName == null || sortName.equals("newest")) {
            orders.add(cb.desc(root.get("created_at")));
        } else if (sortName.equals("price_asc")) {
            orders.add(cb.asc(root.get("product_price")));
        } else if (sortName.equals("price_desc")) {
            orders.add(cb.desc(root.get("product_price")));
        } else if (sortName.equals("name_asc")) {
            orders.add(cb.asc(root.get("product_name")));
        } else if (sortName.equals("name_desc")) {
            orders.add(cb.desc(root.get("product_name")));
        } else if (sortName.equals("best_selling")) {
            orders.add(cb.desc(root.get("sold_count")));
            orders.add(cb.desc(root.get("created_at")));
        }
        // Cuối cùng sắp theo id để thứ tự luôn ổn định
        orders.add(cb.desc(root.get("product_id")));
        query.orderBy(orders);
    }

    // Điều kiện lọc theo các tham số người dùng gửi lên
    public static Specification<Products> search(final ProductSearchDTO search, final List<Integer> categoryIds) {
        return new Specification<Products>() {
            @Override
            public Predicate toPredicate(Root<Products> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                return buildPredicate(search, categoryIds, root, query, cb);
            }
        };
    }

    private static Predicate buildPredicate(ProductSearchDTO search, List<Integer> categoryIds,
                                            Root<Products> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
        // Bước 0: tạo danh sách điều kiện, điều kiện nào có tham số thì thêm vào
        List<Predicate> predicates = new ArrayList<>();

        // Bước 1: lấy luôn danh mục trong một câu truy vấn (bỏ qua câu đếm tổng)
        if (query.getResultType() != Long.class && query.getResultType() != long.class) {
            root.fetch("category");
        }

        // Bước 2: chỉ lấy sản phẩm đang hoạt động
        predicates.add(cb.isTrue(root.<Boolean>get("is_active")));

        addKeyword(predicates, search.getKeyword(), root, cb);
        addCategory(predicates, categoryIds, root);
        addManufacturers(predicates, search.getManufacturers(), root);
        addPriceRange(predicates, search, root, cb);

        // Bước 7: chỉ lấy sản phẩm còn hàng
        if (search.getInStock() != null && search.getInStock()) {
            predicates.add(cb.greaterThan(root.<Integer>get("quantity"), 0));
        }

        addAttributes(predicates, search.getAttributes(), root, query, cb);

        // Bước 9: sắp xếp kết quả
        applySort(search.getSort(), root, query, cb);

        // Bước 10: ghép tất cả điều kiện bằng AND
        return cb.and(predicates.toArray(new Predicate[0]));
    }

    private static void addKeyword(List<Predicate> predicates, String keyword, Root<Products> root, CriteriaBuilder cb) {
        // Bước 3: tìm từ khóa trong tên, mã nhà sản xuất, sku, hãng (không phân biệt hoa thường)
        if (keyword == null || keyword.trim().isEmpty()) {
            return;
        }
        String pattern = "%" + keyword.trim().toLowerCase() + "%";
        Predicate byName = cb.like(cb.lower(root.<String>get("product_name")), pattern);
        Predicate byPartNumber = cb.like(cb.lower(root.<String>get("part_number")), pattern);
        Predicate bySku = cb.like(cb.lower(root.<String>get("sku")), pattern);
        Predicate byManufacturer = cb.like(cb.lower(root.<String>get("manufacturer")), pattern);
        predicates.add(cb.or(byName, byPartNumber, bySku, byManufacturer));
    }

    private static void addCategory(List<Predicate> predicates, List<Integer> categoryIds, Root<Products> root) {
        // Bước 4: lọc theo danh mục (đã gồm cả danh mục con)
        if (categoryIds != null && !categoryIds.isEmpty()) {
            predicates.add(root.get("category").get("category_id").in(categoryIds));
        }
    }

    private static void addManufacturers(List<Predicate> predicates, List<String> manufacturers, Root<Products> root) {
        // Bước 5: lọc theo hãng, nhiều hãng thì tính là HOẶC
        if (manufacturers != null && !manufacturers.isEmpty()) {
            predicates.add(root.get("manufacturer").in(manufacturers));
        }
    }

    private static void addPriceRange(List<Predicate> predicates, ProductSearchDTO search, Root<Products> root, CriteriaBuilder cb) {
        // Bước 6: lọc theo khoảng giá (bao gồm hai đầu)
        if (search.getMinPrice() != null) {
            predicates.add(cb.greaterThanOrEqualTo(root.<java.math.BigDecimal>get("product_price"), search.getMinPrice()));
        }
        if (search.getMaxPrice() != null) {
            predicates.add(cb.lessThanOrEqualTo(root.<java.math.BigDecimal>get("product_price"), search.getMaxPrice()));
        }
    }

    private static void addAttributes(List<Predicate> predicates, Map<String, List<String>> attributes,
                                      Root<Products> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
        // Bước 8: mỗi tên thông số là một EXISTS (khác tên = AND, cùng tên nhiều giá trị = OR)
        if (attributes == null) {
            return;
        }
        for (Map.Entry<String, List<String>> entry : attributes.entrySet()) {
            Subquery<Integer> sub = query.subquery(Integer.class);
            Root<ProductAttribute> attr = sub.from(ProductAttribute.class);
            sub.select(attr.<Integer>get("id"));
            sub.where(
                    cb.equal(attr.get("product"), root),
                    cb.equal(attr.<String>get("attr_name"), entry.getKey()),
                    attr.get("attr_value").in(entry.getValue())
            );
            predicates.add(cb.exists(sub));
        }
    }
}
