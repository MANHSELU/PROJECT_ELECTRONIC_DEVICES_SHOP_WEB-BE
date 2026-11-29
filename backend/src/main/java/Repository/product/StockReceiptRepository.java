package Repository.product;

import Model.StockReceipt;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;

@Repository
public interface StockReceiptRepository extends JpaRepository<StockReceipt, Integer> {
    long countByReceiptCodeStartingWith(String prefix);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from StockReceipt r where r.id = :id")
    StockReceipt findByIdForUpdate(@Param("id") int id);

    @Query(value = "select r from StockReceipt r where "
            + "(:status is null or r.status = :status) "
            + "and (:supplierId = 0 or r.supplier.id = :supplierId) "
            + "and (:fromDate is null or r.receivedDate >= :fromDate) "
            + "and (:toDate is null or r.receivedDate <= :toDate) "
            + "order by r.id desc",
            countQuery = "select count(r) from StockReceipt r where "
                    + "(:status is null or r.status = :status) "
                    + "and (:supplierId = 0 or r.supplier.id = :supplierId) "
                    + "and (:fromDate is null or r.receivedDate >= :fromDate) "
                    + "and (:toDate is null or r.receivedDate <= :toDate)")
    Page<StockReceipt> search(@Param("status") StockReceipt.Status status,
                              @Param("supplierId") int supplierId,
                              @Param("fromDate") LocalDate fromDate,
                              @Param("toDate") LocalDate toDate,
                              Pageable pageable);
}
