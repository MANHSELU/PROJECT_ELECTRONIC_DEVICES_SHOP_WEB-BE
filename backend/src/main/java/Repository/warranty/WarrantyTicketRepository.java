package Repository.warranty;

import Model.WarrantyTicket;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarrantyTicketRepository extends JpaRepository<WarrantyTicket, Integer> {
    long countByCodeStartingWith(String prefix);

    @Query(value = "select t from WarrantyTicket t where (:status is null or t.status = :status)"
            + " and (:keyword is null or lower(t.code) like :keyword or lower(t.customerName) like :keyword"
            + " or t.customerPhone like :keyword or lower(t.productName) like :keyword"
            + " or lower(t.serialNumber) like :keyword) order by t.id desc",
            countQuery = "select count(t) from WarrantyTicket t where (:status is null or t.status = :status)"
                    + " and (:keyword is null or lower(t.code) like :keyword or lower(t.customerName) like :keyword"
                    + " or t.customerPhone like :keyword or lower(t.productName) like :keyword"
                    + " or lower(t.serialNumber) like :keyword)")
    Page<WarrantyTicket> search(@Param("status") WarrantyTicket.Status status, @Param("keyword") String keyword,
                                Pageable pageable);

    @Query("select t.status, count(t) from WarrantyTicket t group by t.status")
    List<Object[]> countByStatus();

    @Query("select t from WarrantyTicket t where t.order.order_id = :orderId order by t.id desc")
    List<WarrantyTicket> findByOrderId(@Param("orderId") int orderId);
}
