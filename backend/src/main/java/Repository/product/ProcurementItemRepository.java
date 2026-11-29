package Repository.product;

import Model.ProcurementItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProcurementItemRepository extends JpaRepository<ProcurementItem, Integer> {
    @Query(value = "select p from ProcurementItem p left join p.supplier s where p.status in :statuses"
            + " and (:supplierId is null or s.id = :supplierId)"
            + " and (:orderId is null or p.order.order_id = :orderId) order by p.id desc",
            countQuery = "select count(p) from ProcurementItem p left join p.supplier s where p.status in :statuses"
                    + " and (:supplierId is null or s.id = :supplierId)"
                    + " and (:orderId is null or p.order.order_id = :orderId)")
    Page<ProcurementItem> search(@Param("statuses") List<ProcurementItem.Status> statuses,
                                 @Param("supplierId") Integer supplierId,
                                 @Param("orderId") Integer orderId,
                                 Pageable pageable);

    @Query("select p from ProcurementItem p where p.order.order_id = :orderId order by p.id asc")
    List<ProcurementItem> findItemsOfOrder(@Param("orderId") int orderId);

    @Query("select count(p) from ProcurementItem p where p.status in :statuses")
    long countByStatuses(@Param("statuses") List<ProcurementItem.Status> statuses);
}
