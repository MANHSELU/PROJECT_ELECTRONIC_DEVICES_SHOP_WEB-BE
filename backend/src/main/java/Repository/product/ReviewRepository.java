package Repository.product;

import Model.Reviews;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<Reviews, Integer> {
    // Danh sách đánh giá của một sản phẩm, mới nhất trước
    @Query(value = "select r from Reviews r where r.product.product_id = :productId order by r.createAt desc",
            countQuery = "select count(r) from Reviews r where r.product.product_id = :productId")
    Page<Reviews> findByProductId(@Param("productId") int productId, Pageable pageable);

    @Query("select count(r) from Reviews r where r.user.user_id = :userId and r.product.product_id = :productId")
    long countByUserAndProduct(@Param("userId") int userId, @Param("productId") int productId);

    @Query("select count(r) from Reviews r where r.product.product_id = :productId")
    long countByProductId(@Param("productId") int productId);

    // Trả về null nếu sản phẩm chưa có đánh giá
    @Query("select avg(r.rating) from Reviews r where r.product.product_id = :productId")
    Double averageRatingByProductId(@Param("productId") int productId);

    // Admin: lọc tùy chọn theo sản phẩm và số sao, mới nhất trước
    @Query(value = "select r from Reviews r where (:productId is null or r.product.product_id = :productId) "
            + "and (:rating is null or r.rating = :rating) order by r.createAt desc",
            countQuery = "select count(r) from Reviews r where (:productId is null or r.product.product_id = :productId) "
                    + "and (:rating is null or r.rating = :rating)")
    Page<Reviews> searchForAdmin(@Param("productId") Integer productId,
                                 @Param("rating") Integer rating,
                                 Pageable pageable);

    @Query("select r from Reviews r where r.rating >= 4 and r.comment is not null and trim(r.comment) <> '' "
            + "order by r.createAt desc, r.review_id desc")
    List<Reviews> findLatestGoodReviews(Pageable pageable);
}
