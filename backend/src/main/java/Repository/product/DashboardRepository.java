package Repository.product;

import Model.Order;
import Model.Products;
import Model.Users;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface DashboardRepository extends JpaRepository<Order, Integer> {

    // Đơn tính doanh thu trong khoảng ngày: đã PAID, hoặc COD và đã DELIVERED
    @Query("select o from Order o where o.createdAt >= :from and o.createdAt < :to "
            + "and (o.paymentStatus = :paid or ((o.paymentMethod = :cod or o.paymentMethod = :cash) and o.status = :delivered))")
    List<Order> findRevenueOrders(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
                                  @Param("paid") Order.PaymentStatus paid,
                                  @Param("cod") Order.PaymentMethod cod,
                                  @Param("cash") Order.PaymentMethod cash,
                                  @Param("delivered") Order.Status delivered);

    // Tất cả đơn tính doanh thu (không giới hạn ngày)
    @Query("select o from Order o where o.paymentStatus = :paid "
            + "or ((o.paymentMethod = :cod or o.paymentMethod = :cash) and o.status = :delivered)")
    List<Order> findAllRevenueOrders(@Param("paid") Order.PaymentStatus paid,
                                     @Param("cod") Order.PaymentMethod cod,
                                     @Param("cash") Order.PaymentMethod cash,
                                     @Param("delivered") Order.Status delivered);

    // Đếm số đơn theo từng trạng thái: mỗi dòng là [status, count]
    @Query("select o.status, count(o) from Order o group by o.status")
    List<Object[]> countOrdersByStatus();

    // Top sản phẩm bán chạy: mỗi dòng là [id, name, sku, soldQuantity, revenue]
    @Query("select d.product.product_id, d.product.product_name, d.product.sku, "
            + "sum(d.quantity), sum(d.quantity * d.price) "
            + "from OrderDetail d where d.order.createdAt >= :from and d.order.createdAt < :to "
            + "and d.order.status <> :cancelled "
            + "group by d.product.product_id, d.product.product_name, d.product.sku "
            + "order by sum(d.quantity) desc")
    List<Object[]> findTopProducts(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
                                   @Param("cancelled") Order.Status cancelled, Pageable pageable);

    // Sản phẩm đang bán nhưng sắp hết hàng
    @Query("select p from Products p where p.is_active = true and p.quantity <= :threshold "
            + "order by p.quantity asc")
    List<Products> findLowStock(@Param("threshold") int threshold, Pageable pageable);

    // Đếm người dùng theo vai trò
    @Query("select count(u) from Users u where u.role = :role")
    long countUsersByRole(@Param("role") Users.Role role);

    // Khách hàng mới: dùng token_created_at (lúc đăng ký) vì bảng Users chưa có ngày tạo
    @Query("select count(u) from Users u where u.role = :role and u.token_created_at >= :from")
    long countNewUsers(@Param("role") Users.Role role, @Param("from") LocalDateTime from);
}
