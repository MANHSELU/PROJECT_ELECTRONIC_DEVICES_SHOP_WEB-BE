package Repository.cash;

import Model.PaymentReceipt;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PaymentReceiptRepository extends JpaRepository<PaymentReceipt, Integer> {
    long countByCodeStartingWith(String prefix);

    @Query("select r from PaymentReceipt r where r.order.order_id = :orderId order by r.id asc")
    List<PaymentReceipt> findByOrderId(@Param("orderId") int orderId);

    @Query("select count(r) from PaymentReceipt r where r.order.order_id = :orderId")
    long countByOrderId(@Param("orderId") int orderId);

    @Query("select r from PaymentReceipt r where r.shift.id = :shiftId order by r.id asc")
    List<PaymentReceipt> findByShiftId(@Param("shiftId") int shiftId);

    @Query(value = "select r from PaymentReceipt r where "
            + "(:method is null or r.method = :method) "
            + "and (:type is null or r.type = :type) "
            + "and (:staffId = 0 or r.createdBy.user_id = :staffId) "
            + "and (:fromTime is null or r.createdAt >= :fromTime) "
            + "and (:toTime is null or r.createdAt < :toTime) "
            + "and (:keyword is null or lower(r.code) like :keyword or lower(r.order.orderCode) like :keyword "
            + "or lower(r.order.customerName) like :keyword or r.order.customerPhone like :keyword) "
            + "order by r.id desc",
            countQuery = "select count(r) from PaymentReceipt r where "
                    + "(:method is null or r.method = :method) "
                    + "and (:type is null or r.type = :type) "
                    + "and (:staffId = 0 or r.createdBy.user_id = :staffId) "
                    + "and (:fromTime is null or r.createdAt >= :fromTime) "
                    + "and (:toTime is null or r.createdAt < :toTime) "
                    + "and (:keyword is null or lower(r.code) like :keyword or lower(r.order.orderCode) like :keyword "
                    + "or lower(r.order.customerName) like :keyword or r.order.customerPhone like :keyword)")
    Page<PaymentReceipt> search(@Param("method") PaymentReceipt.Method method,
                                @Param("type") PaymentReceipt.Type type,
                                @Param("staffId") int staffId,
                                @Param("fromTime") LocalDateTime fromTime,
                                @Param("toTime") LocalDateTime toTime,
                                @Param("keyword") String keyword,
                                Pageable pageable);

    @Query("select r from PaymentReceipt r where "
            + "(:method is null or r.method = :method) "
            + "and (:type is null or r.type = :type) "
            + "and (:staffId = 0 or r.createdBy.user_id = :staffId) "
            + "and (:fromTime is null or r.createdAt >= :fromTime) "
            + "and (:toTime is null or r.createdAt < :toTime) "
            + "and (:keyword is null or lower(r.code) like :keyword or lower(r.order.orderCode) like :keyword "
            + "or lower(r.order.customerName) like :keyword or r.order.customerPhone like :keyword)")
    List<PaymentReceipt> searchAll(@Param("method") PaymentReceipt.Method method,
                                   @Param("type") PaymentReceipt.Type type,
                                   @Param("staffId") int staffId,
                                   @Param("fromTime") LocalDateTime fromTime,
                                   @Param("toTime") LocalDateTime toTime,
                                   @Param("keyword") String keyword);
}
