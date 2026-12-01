package Repository.warranty;

import Model.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarrantyOrderRepository extends JpaRepository<Order, Integer> {
    @Query("select o from Order o where o.status = :status order by o.order_id desc")
    List<Order> findOrdersWithStatus(@Param("status") Order.Status status);

    @Query("select o from Order o where upper(o.orderCode) = upper(:orderCode)")
    List<Order> findByCodeIgnoreCase(@Param("orderCode") String orderCode);
}
