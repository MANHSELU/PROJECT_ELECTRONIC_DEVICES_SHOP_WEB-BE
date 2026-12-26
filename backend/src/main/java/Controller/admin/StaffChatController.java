package Controller.admin;

import DTO.AddChatMembersRequestDTO;
import DTO.ChatMessageDTO;
import DTO.ChatRoomDTO;
import DTO.ChatStaffDTO;
import DTO.DirectChatRequestDTO;
import DTO.GroupChatRequestDTO;
import DTO.SendMessageRequestDTO;
import DTO.UnreadCountDTO;
import Interface.ChatService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/chat")
@PreAuthorize("hasAnyRole('ADMIN','SALE','TECHNICIAN')")
public class StaffChatController {
    @Autowired
    private ChatService chatService;

    @GetMapping("/staff")
    public ResponseEntity<List<ChatStaffDTO>> listStaff(Authentication authentication) {
        return ResponseEntity.ok(chatService.listStaff((String) authentication.getPrincipal()));
    }

    @GetMapping("/rooms")
    public ResponseEntity<List<ChatRoomDTO>> listRooms(Authentication authentication) {
        return ResponseEntity.ok(chatService.listRooms((String) authentication.getPrincipal()));
    }

    @PostMapping("/direct")
    public ResponseEntity<ChatRoomDTO> openDirect(Authentication authentication, @RequestBody DirectChatRequestDTO request) {
        return ResponseEntity.ok(chatService.openDirect((String) authentication.getPrincipal(), request.getUserId()));
    }

    @PostMapping("/groups")
    public ResponseEntity<ChatRoomDTO> createGroup(Authentication authentication, @RequestBody GroupChatRequestDTO request) {
        return ResponseEntity.status(201).body(chatService.createGroup((String) authentication.getPrincipal(), request));
    }

    @GetMapping("/rooms/{roomId}/messages")
    public ResponseEntity<List<ChatMessageDTO>> getMessages(Authentication authentication, @PathVariable int roomId) {
        return ResponseEntity.ok(chatService.getMessages((String) authentication.getPrincipal(), roomId));
    }

    @PostMapping("/rooms/{roomId}/messages")
    public ResponseEntity<ChatMessageDTO> send(Authentication authentication, @PathVariable int roomId,
                                               @RequestBody SendMessageRequestDTO request) {
        return ResponseEntity.status(201).body(chatService.send((String) authentication.getPrincipal(), roomId, request.getContent()));
    }

    @PostMapping("/rooms/{roomId}/members")
    public ResponseEntity<ChatRoomDTO> addMembers(Authentication authentication, @PathVariable int roomId,
                                                  @RequestBody AddChatMembersRequestDTO request) {
        return ResponseEntity.ok(chatService.addMembers((String) authentication.getPrincipal(), roomId, request.getUserIds()));
    }

    @DeleteMapping("/rooms/{roomId}/members/{userId}")
    public ResponseEntity<ChatRoomDTO> removeMember(Authentication authentication, @PathVariable int roomId,
                                                    @PathVariable int userId) {
        return ResponseEntity.ok(chatService.removeMember((String) authentication.getPrincipal(), roomId, userId));
    }

    @PostMapping("/rooms/{roomId}/leave")
    public ResponseEntity<?> leave(Authentication authentication, @PathVariable int roomId) {
        chatService.leave((String) authentication.getPrincipal(), roomId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/unread-count")
    public ResponseEntity<UnreadCountDTO> getUnreadCount(Authentication authentication) {
        return ResponseEntity.ok(chatService.getUnreadCount((String) authentication.getPrincipal()));
    }
}
