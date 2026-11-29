package Controller.admin;

import DTO.ConversationDTO;
import DTO.MessageDTO;
import DTO.SendMessageRequestDTO;
import DTO.UnreadCountDTO;
import Interface.MessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminMessageController {
    @Autowired
    private MessageService messageService;

    @GetMapping("/conversations")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getConversations() {
        List<ConversationDTO> conversations = messageService.getConversations();
        return ResponseEntity.ok(conversations);
    }

    @GetMapping("/conversations/{userId}/messages")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getMessages(Authentication authentication, @PathVariable int userId) {
        String email = (String) authentication.getPrincipal();
        List<MessageDTO> messages = messageService.getConversationMessages(email, userId);
        return ResponseEntity.ok(messages);
    }

    @PostMapping("/conversations/{userId}/messages")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> sendMessage(Authentication authentication, @PathVariable int userId,
                                         @RequestBody SendMessageRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        MessageDTO created = messageService.sendFromAdmin(email, userId, request.getContent());
        return ResponseEntity.status(201).body(created);
    }

    @GetMapping("/messages/unread-count")
    @PreAuthorize("hasAnyRole('ADMIN','SALE')")
    public ResponseEntity<?> getUnreadCount() {
        UnreadCountDTO count = messageService.getAdminUnreadCount();
        return ResponseEntity.ok(count);
    }
}
