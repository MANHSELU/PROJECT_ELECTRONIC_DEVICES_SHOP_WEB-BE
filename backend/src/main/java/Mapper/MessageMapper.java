package Mapper;

import DTO.ConversationDTO;
import DTO.MessageDTO;
import Model.Messages;
import Model.Users;
import org.springframework.stereotype.Component;

@Component
public class MessageMapper {

    // Đổi tin nhắn sang DTO, fromMe cho biết người đang xem có phải người gửi không
    public MessageDTO toDTO(Messages message, int viewerId) {
        MessageDTO dto = new MessageDTO();
        dto.setId(message.getId());
        dto.setContent(message.getContent());
        dto.setCreatedAt(message.getCreateAt());
        dto.setFromMe(message.getSender().getUser_id() == viewerId);
        return dto;
    }

    // Đổi một cuộc trò chuyện (khách + tin cuối + số tin chưa đọc) sang DTO
    public ConversationDTO toConversationDTO(Users member, Messages lastMessage, long unreadCount) {
        ConversationDTO dto = new ConversationDTO();
        dto.setUserId(member.getUser_id());
        dto.setUserName(member.getUser_name());
        dto.setEmail(member.getEmail());
        dto.setLastMessage(lastMessage.getContent());
        dto.setLastAt(lastMessage.getCreateAt());
        dto.setUnreadCount(unreadCount);
        return dto;
    }
}
