package Repository.chat;

import Model.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Integer> {
    @Query("select m from ChatMessage m where m.room.id = :roomId order by m.id desc")
    List<ChatMessage> findLatest(@Param("roomId") int roomId, Pageable pageable);

    @Query("select count(m) from ChatMessage m where m.room.id = :roomId and m.id > :afterId and m.sender.user_id <> :userId")
    long countUnread(@Param("roomId") int roomId, @Param("afterId") int afterId, @Param("userId") int userId);
}
