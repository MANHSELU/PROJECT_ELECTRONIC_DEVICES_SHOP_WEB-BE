package Interface;

import DTO.ChatMessageDTO;
import DTO.ChatRoomDTO;
import DTO.ChatStaffDTO;
import DTO.GroupChatRequestDTO;
import DTO.UnreadCountDTO;

import java.util.List;

public interface ChatService {
    List<ChatStaffDTO> listStaff(String email);

    ChatRoomDTO openDirect(String email, Integer userId);

    ChatRoomDTO createGroup(String email, GroupChatRequestDTO request);

    List<ChatRoomDTO> listRooms(String email);

    List<ChatMessageDTO> getMessages(String email, int roomId);

    ChatMessageDTO send(String email, int roomId, String content);

    ChatRoomDTO addMembers(String email, int roomId, List<Integer> userIds);

    ChatRoomDTO removeMember(String email, int roomId, int userId);

    void leave(String email, int roomId);

    UnreadCountDTO getUnreadCount(String email);
}
