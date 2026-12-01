package Repository.customer;

import Model.Order;
import Model.Quote;
import Model.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface CustomerProfileRepository extends JpaRepository<Order, Integer> {

    @Query("select o from Order o order by o.order_id desc")
    List<Order> findAllOrdersNewestFirst();

    @Query("select q from Quote q order by q.id desc")
    List<Quote> findAllQuotesNewestFirst();

    @Query("select u from Users u where u.role = :role order by u.user_id desc")
    List<Users> findUsersByRole(@Param("role") Users.Role role);

    @Query("select q from Quote q left join q.createdBy u where q.status = :sent "
            + "and q.validUntil >= :now and q.validUntil <= :until "
            + "and (:staffId is null or u.user_id = :staffId) "
            + "order by q.validUntil asc, q.id asc")
    List<Quote> findExpiringQuotes(@Param("sent") Quote.Status sent, @Param("now") LocalDateTime now,
                                   @Param("until") LocalDateTime until, @Param("staffId") Integer staffId);
}
