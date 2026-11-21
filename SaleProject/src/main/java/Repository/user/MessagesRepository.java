package Repository.user;

import Model.Messages;
import Model.Users;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessagesRepository extends JpaRepository<Messages, Integer> {

    // Toàn bộ tin nhắn gửi đi hoặc nhận về của một khách, cũ trước mới sau
    @Query("select m from Messages m where m.sender.user_id = :userId or m.reciever.user_id = :userId "
            + "order by m.createAt asc, m.id asc")
    List<Messages> findConversation(@Param("userId") int userId);

    // Tin mới nhất của một khách (dùng với PageRequest.of(0, 1))
    @Query("select m from Messages m where m.sender.user_id = :userId or m.reciever.user_id = :userId "
            + "order by m.createAt desc, m.id desc")
    List<Messages> findLatestOfUser(@Param("userId") int userId, Pageable pageable);

    // Đánh dấu đã đọc các tin gửi tới người này
    @Modifying
    @Query("update Messages m set m.isRead = true where m.reciever.user_id = :userId and m.isRead = false")
    int markReceivedAsRead(@Param("userId") int userId);

    // Đánh dấu đã đọc các tin khách này gửi đi
    @Modifying
    @Query("update Messages m set m.isRead = true where m.sender.user_id = :userId and m.isRead = false")
    int markSentAsRead(@Param("userId") int userId);

    // Số tin gửi tới người này mà chưa đọc
    @Query("select count(m) from Messages m where m.reciever.user_id = :userId and m.isRead = false")
    long countUnreadReceived(@Param("userId") int userId);

    // Số tin chưa đọc mà khách này gửi cho shop
    @Query("select count(m) from Messages m where m.sender.user_id = :userId and m.isRead = false")
    long countUnreadSentBy(@Param("userId") int userId);

    // Tổng tin của mọi khách gửi cho shop mà chưa đọc
    @Query("select count(m) from Messages m where m.sender.role = :memberRole and m.isRead = false")
    long countUnreadFromMembers(@Param("memberRole") Users.Role memberRole);

    // Những khách đã có tin nhắn (gửi hoặc nhận)
    @Query("select u from Users u where u.role = :memberRole and exists "
            + "(select m.id from Messages m where m.sender.user_id = u.user_id or m.reciever.user_id = u.user_id)")
    List<Users> findMembersWithMessages(@Param("memberRole") Users.Role memberRole);

    // Danh sách admin, user_id nhỏ nhất đứng đầu
    @Query("select u from Users u where u.role = :adminRole order by u.user_id asc")
    List<Users> findAdminsOrdered(@Param("adminRole") Users.Role adminRole);
}
