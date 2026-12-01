package Repository.cash;

import Model.CashShift;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface CashShiftRepository extends JpaRepository<CashShift, Integer> {
    @Query("select s from CashShift s where s.staff.user_id = :staffId and s.status = :status order by s.id desc")
    List<CashShift> findByStaffAndStatus(@Param("staffId") int staffId, @Param("status") CashShift.Status status);

    @Query(value = "select s from CashShift s where "
            + "(:staffId = 0 or s.staff.user_id = :staffId) "
            + "and (:fromTime is null or s.openedAt >= :fromTime) "
            + "and (:toTime is null or s.openedAt < :toTime) "
            + "order by s.id desc",
            countQuery = "select count(s) from CashShift s where "
                    + "(:staffId = 0 or s.staff.user_id = :staffId) "
                    + "and (:fromTime is null or s.openedAt >= :fromTime) "
                    + "and (:toTime is null or s.openedAt < :toTime)")
    Page<CashShift> search(@Param("staffId") int staffId,
                           @Param("fromTime") LocalDateTime fromTime,
                           @Param("toTime") LocalDateTime toTime,
                           Pageable pageable);
}
