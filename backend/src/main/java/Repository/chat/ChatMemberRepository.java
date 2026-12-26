package Repository.chat;

import Model.ChatMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMemberRepository extends JpaRepository<ChatMember, Integer> {
    @Query("select m from ChatMember m where m.user.user_id = :userId")
    List<ChatMember> findOfUser(@Param("userId") int userId);

    @Query("select m from ChatMember m where m.room.id = :roomId order by m.id asc")
    List<ChatMember> findOfRoom(@Param("roomId") int roomId);

    @Query("select m from ChatMember m where m.room.id = :roomId and m.user.user_id = :userId")
    ChatMember findOne(@Param("roomId") int roomId, @Param("userId") int userId);
}
