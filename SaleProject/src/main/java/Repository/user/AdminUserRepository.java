package Repository.user;

import Model.Users;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface AdminUserRepository extends JpaRepository<Users, Integer> {

    // Tìm theo từ khóa (email hoặc tên), không lọc trạng thái
    @Query("select u from Users u where lower(u.email) like lower(concat('%', :keyword, '%')) "
            + "or lower(u.user_name) like lower(concat('%', :keyword, '%'))")
    Page<Users> search(@Param("keyword") String keyword, Pageable pageable);

    // Tìm theo từ khóa và lọc theo trạng thái
    @Query("select u from Users u where u.status = :status and "
            + "(lower(u.email) like lower(concat('%', :keyword, '%')) "
            + "or lower(u.user_name) like lower(concat('%', :keyword, '%')))")
    Page<Users> searchByStatus(@Param("keyword") String keyword, @Param("status") Users.Status status,
                               Pageable pageable);

    // Đếm số đơn của một người dùng
    @Query("select count(o) from Order o where o.users.user_id = :userId")
    long countOrdersByUser(@Param("userId") int userId);
}
