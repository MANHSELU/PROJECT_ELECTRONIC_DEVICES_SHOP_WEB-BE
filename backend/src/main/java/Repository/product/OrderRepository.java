package Repository.product;

import Model.Order;
import Model.Users;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Integer>, JpaSpecificationExecutor<Order> {
    Page<Order> findByUsers(Users users, Pageable pageable);

    long countByOrderCodeStartingWith(String prefix);

    Optional<Order> findByOrderCode(String orderCode);

    // Lấy các đơn chưa thanh toán, tạo trước mốc thời gian cho trước
    List<Order> findByStatusAndPaymentMethodAndPaymentStatusAndCreatedAtBefore(
            Order.Status status, Order.PaymentMethod paymentMethod,
            Order.PaymentStatus paymentStatus, LocalDateTime createdAt);

    @Query("select count(o) from Order o where o.status in :statuses")
    long countByStatuses(@Param("statuses") List<Order.Status> statuses);

    @Query("select count(o) from Order o where o.status = :status and o.source = :source")
    long countByStatusAndSource(@Param("status") Order.Status status, @Param("source") Order.Source source);

    @Query("select o from Order o where o.needsAssembly = true and (o.status in :statuses"
            + " or (o.status = :waitingStock and o.assignedTechnician is not null))"
            + " order by o.createdAt asc, o.order_id asc")
    List<Order> findAssemblyJobs(@Param("statuses") List<Order.Status> statuses,
                                 @Param("waitingStock") Order.Status waitingStock);
}
