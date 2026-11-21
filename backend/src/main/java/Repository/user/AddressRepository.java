package Repository.user;

import Model.Address;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AddressRepository extends JpaRepository<Address, Integer> {

    // Mặc định lên đầu, sau đó cũ nhất trước
    @Query("select a from Address a where a.user.user_id = :userId "
            + "order by a.isDefault desc, a.createdAt asc, a.id asc")
    List<Address> findByUserSorted(@Param("userId") int userId);

    @Query("select count(a) from Address a where a.user.user_id = :userId")
    long countByUser(@Param("userId") int userId);
}
