package Repository.warranty;

import Model.WarrantyStatusHistory;
import Model.WarrantyTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WarrantyStatusHistoryRepository extends JpaRepository<WarrantyStatusHistory, Integer> {
    @Query("select h from WarrantyStatusHistory h where h.ticket = :ticket order by h.changedAt asc, h.id asc")
    List<WarrantyStatusHistory> findHistoryOfTicket(@Param("ticket") WarrantyTicket ticket);
}
