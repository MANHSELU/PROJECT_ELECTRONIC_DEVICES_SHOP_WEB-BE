package Repository.product;

import Model.Images;
import Model.ProductAttribute;
import Model.Products;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

// Các truy vấn đọc dành cho trang danh sách, chi tiết và bộ lọc
@Repository
public interface ProductCatalogRepository extends JpaRepository<Products, Integer> {

    // Lấy ảnh của nhiều sản phẩm một lần (tránh N+1), ảnh đầu tiên = id nhỏ nhất
    @Query("select i from Images i where i.products.product_id in :productIds order by i.image_id asc")
    List<Images> findImagesOfProducts(@Param("productIds") List<Integer> productIds);

    // Thông số của một sản phẩm theo thứ tự hiển thị
    @Query("select a from ProductAttribute a where a.product.product_id = :productId order by a.sort_order asc, a.id asc")
    List<ProductAttribute> findAttributesOfProduct(@Param("productId") int productId);

    // Đếm sản phẩm theo hãng trong các danh mục: [manufacturer, count]
    @Query("select p.manufacturer, count(p) from Products p "
            + "where p.is_active = true and p.manufacturer is not null "
            + "and p.category.category_id in :categoryIds "
            + "group by p.manufacturer order by p.manufacturer asc")
    List<Object[]> countByManufacturer(@Param("categoryIds") List<Integer> categoryIds);

    // Giá thấp nhất và cao nhất: một dòng [min, max]
    @Query("select min(p.product_price), max(p.product_price) from Products p "
            + "where p.is_active = true and p.category.category_id in :categoryIds")
    List<Object[]> findPriceRange(@Param("categoryIds") List<Integer> categoryIds);

    // Đếm sản phẩm theo từng giá trị thông số: [attr_name, attr_value, count]
    @Query("select a.attr_name, a.attr_value, count(a) from ProductAttribute a "
            + "where a.product.is_active = true and a.product.category.category_id in :categoryIds "
            + "group by a.attr_name, a.attr_value order by a.attr_name asc, a.attr_value asc")
    List<Object[]> countByAttributeValue(@Param("categoryIds") List<Integer> categoryIds);
}
