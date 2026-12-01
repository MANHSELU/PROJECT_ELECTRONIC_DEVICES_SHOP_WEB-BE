package Repository.product;

import Model.Order;
import Model.Quote;
import Model.Users;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface SaleOverviewRepository extends JpaRepository<Order, Integer> {

    @Query("select o from Order o left join o.createdBy u where o.createdAt >= :from and o.createdAt < :to "
            + "and (:staffId is null or u.user_id = :staffId)")
    List<Order> findOrdersInRange(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
                                  @Param("staffId") Integer staffId);

    @Query("select d.product.product_id, d.product.product_name, d.product.sku, "
            + "sum(d.quantity), sum(d.quantity * d.price) "
            + "from OrderDetail d join d.order o left join o.createdBy u "
            + "where o.createdAt >= :from and o.createdAt < :to and o.status <> :cancelled "
            + "and (:staffId is null or u.user_id = :staffId) "
            + "group by d.product.product_id, d.product.product_name, d.product.sku "
            + "order by sum(d.quantity) desc")
    List<Object[]> findTopProducts(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
                                   @Param("cancelled") Order.Status cancelled,
                                   @Param("staffId") Integer staffId, Pageable pageable);

    @Query("select q from Quote q left join q.createdBy u where q.createdAt >= :from and q.createdAt < :to "
            + "and (:staffId is null or u.user_id = :staffId)")
    List<Quote> findQuotesInRange(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
                                  @Param("staffId") Integer staffId);

    @Query("select q from Quote q left join q.createdBy u where q.status = :sent "
            + "and (q.validUntil is null or q.validUntil >= :now) "
            + "and (:staffId is null or u.user_id = :staffId) "
            + "order by case when q.validUntil is null then 1 else 0 end, q.validUntil asc, q.id asc")
    List<Quote> findFollowUpQuotes(@Param("sent") Quote.Status sent, @Param("now") LocalDateTime now,
                                   @Param("staffId") Integer staffId, Pageable pageable);

    @Query("select u from Users u where u.role = :admin or u.role = :sale order by u.user_id asc")
    List<Users> findStaffForOverview(@Param("admin") Users.Role admin, @Param("sale") Users.Role sale);
}
