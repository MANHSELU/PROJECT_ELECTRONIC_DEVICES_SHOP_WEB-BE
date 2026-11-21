package Repository.product;

import Model.Products;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.web.bind.annotation.RequestParam;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Products, Integer> {
    @Query(value = "select * from Products where product_id = :product_id",nativeQuery = true)
    Products FindById(@Param("product_id") int  product_id);
    @Query(value = "select * from Products where product_id = :product_id",nativeQuery = true)
    List<Products> FindListById(@Param("product_id") int  product_id);
    @Query(value = "select * from Products where lower(product_name) LIKE lower(concat('%', :productName, '%'))",nativeQuery = true)
    List<Products> FindByProductName(@RequestParam("productName") String productName);
    @Query(value = "select * from Products where category_id = :category_id", nativeQuery = true)
    List<Products> FindByCategory(@Param("category_id") int category_id);
    @Query(value = "select * from Products order by product_price asc",nativeQuery = true)
    List<Products> FindByPriceASC();
    @Query(value = "select * from Products order by product_price desc",nativeQuery = true)
    List<Products> FindByPriceDESC();
    @Query(value = "select * from Products order by product_name asc",nativeQuery = true)
    List<Products> FindByProductNameASC();
    @Query(value = "select * from Products order by product_name desc",nativeQuery = true)
    List<Products> FindByProductNameDESC();
    @Query(value = "select * from Products limit 5", nativeQuery = true)
    List<Products> FindTopProductsList();

    // Trừ kho có điều kiện: trả về 0 nếu không đủ hàng
    @Modifying
    @Query("update Products p set p.quantity = p.quantity - :qty where p.product_id = :id and p.quantity >= :qty")
    int decreaseStock(@Param("id") int id, @Param("qty") int qty);

    // Cộng lại kho khi hủy đơn
    @Modifying
    @Query("update Products p set p.quantity = p.quantity + :qty where p.product_id = :id")
    int increaseStock(@Param("id") int id, @Param("qty") int qty);

    // Kiểm tra trùng SKU khi tạo mới
    boolean existsBySku(String sku);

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
