package Interface;

import DTO.ConversationDTO;
import DTO.MessageDTO;
import DTO.UnreadCountDTO;

import java.util.List;

public interface MessageService {
    List<MessageDTO> getMyMessages(String email);

    MessageDTO sendFromMember(String email, String content);

    UnreadCountDTO getMyUnreadCount(String email);

    List<ConversationDTO> getConversations();

    List<MessageDTO> getConversationMessages(String adminEmail, int memberId);

    MessageDTO sendFromAdmin(String adminEmail, int memberId, String content);

    UnreadCountDTO getAdminUnreadCount();
}
