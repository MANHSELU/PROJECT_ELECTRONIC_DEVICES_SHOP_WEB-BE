package Repository.notification;

import Model.Notifications;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public interface NotificationRepository extends JpaRepository<Notifications, Integer> {

    // Lấy thông báo của một người, mới nhất trước
    @Query("select n from Notifications n where n.users.user_id = :userId order by n.created_at desc, n.notification_id desc")
    Page<Notifications> findByUser(@Param("userId") int userId, Pageable pageable);

    @Query("select count(n) from Notifications n where n.users.user_id = :userId and n.is_read = false")
    long countUnread(@Param("userId") int userId);

    // Đánh dấu tất cả thông báo của một người là đã đọc
    @Modifying
    @Transactional
    @Query("update Notifications n set n.is_read = true where n.users.user_id = :userId and n.is_read = false")
    int markAllRead(@Param("userId") int userId);
}
