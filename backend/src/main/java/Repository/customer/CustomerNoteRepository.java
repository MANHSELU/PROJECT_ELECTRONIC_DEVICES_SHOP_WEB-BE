package Repository.customer;

import Model.CustomerNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface CustomerNoteRepository extends JpaRepository<CustomerNote, Integer> {

    @Query("select n from CustomerNote n where n.customerKey = :customerKey order by n.createdAt desc, n.id desc")
    List<CustomerNote> findByCustomerKeyNewestFirst(@Param("customerKey") String customerKey);

    @Query("select n from CustomerNote n left join n.createdBy u where n.done = false "
            + "and n.followUpDate is not null and n.followUpDate <= :today "
            + "and (:staffId is null or u.user_id = :staffId) "
            + "order by n.followUpDate asc, n.id asc")
    List<CustomerNote> findDueNotes(@Param("today") LocalDate today, @Param("staffId") Integer staffId);
}
