package Repository.product;

import Model.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Integer> {
    @Query("select s from Supplier s where "
            + "(lower(s.name) like lower(concat('%', :keyword, '%')) "
            + "or lower(s.phone) like lower(concat('%', :keyword, '%'))) "
            + "and (:activeOnly = false or s.isActive = true) "
            + "order by s.name asc, s.id asc")
    List<Supplier> search(@Param("keyword") String keyword, @Param("activeOnly") boolean activeOnly);
}
