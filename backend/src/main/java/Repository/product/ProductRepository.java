package Repository.product;

import Model.Products;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface ProductRepository extends JpaRepository<Products, Integer>, JpaSpecificationExecutor<Products> {
    @Query(value = "select * from Products where product_id = :product_id",nativeQuery = true)
    Products FindById(@Param("product_id") int  product_id);

    // Trừ kho có điều kiện: trả về 0 nếu không đủ hàng
    @Modifying
    @Query("update Products p set p.quantity = p.quantity - :qty where p.product_id = :id and p.quantity >= :qty")
    int decreaseStock(@Param("id") int id, @Param("qty") int qty);

    // Cộng lại kho khi hủy đơn
    @Modifying
    @Query("update Products p set p.quantity = p.quantity + :qty where p.product_id = :id")
    int increaseStock(@Param("id") int id, @Param("qty") int qty);

    @Query("select p.quantity from Products p where p.product_id = :id")
    Integer findQuantityById(@Param("id") int id);

    // Kiểm tra trùng SKU khi tạo mới
    boolean existsBySku(String sku);

    Products findBySku(String sku);

    // Kiểm tra trùng SKU khi sửa (bỏ qua chính sản phẩm đang sửa)
    @Query("select count(p) > 0 from Products p where p.sku = :sku and p.product_id <> :id")
    boolean existsSkuOfOtherProduct(@Param("sku") String sku, @Param("id") int id);

    // Danh sách cho admin: gồm cả sản phẩm ẩn; keyword rỗng và categoryId = 0 nghĩa là không lọc
    @Query("select p from Products p where "
            + "(lower(p.product_name) like lower(concat('%', :keyword, '%')) "
            + "or lower(p.sku) like lower(concat('%', :keyword, '%'))) "
            + "and (:categoryId = 0 or p.category.category_id = :categoryId)")
    Page<Products> searchForAdmin(@Param("keyword") String keyword,
                                  @Param("categoryId") int categoryId,
                                  Pageable pageable);
}
