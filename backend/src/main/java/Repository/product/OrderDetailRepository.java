package Repository.product;

import Model.Order;
import Model.OrderDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface OrderDetailRepository extends JpaRepository<OrderDetail, Integer> {
    // Đếm số dòng đơn của user chứa sản phẩm với trạng thái cho trước
    @Query("select count(d) from OrderDetail d where d.order.users.user_id = :userId "
            + "and d.product.product_id = :productId and d.order.status = :status")
    long countByUserAndProductAndStatus(@Param("userId") int userId, @Param("productId") int productId,
                                        @Param("status") Order.Status status);
}
