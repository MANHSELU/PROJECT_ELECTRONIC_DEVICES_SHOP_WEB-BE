package Controller.user;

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
@RequestMapping("/api/messages")
public class MessageController {
    @Autowired
    private MessageService messageService;

    @GetMapping
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<?> getMyMessages(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        List<MessageDTO> messages = messageService.getMyMessages(email);
        return ResponseEntity.ok(messages);
    }

    @PostMapping
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<?> sendMessage(Authentication authentication, @RequestBody SendMessageRequestDTO request) {
        String email = (String) authentication.getPrincipal();
        MessageDTO created = messageService.sendFromMember(email, request.getContent());
        return ResponseEntity.status(201).body(created);
    }

    @GetMapping("/unread-count")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<?> getUnreadCount(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        UnreadCountDTO count = messageService.getMyUnreadCount(email);
        return ResponseEntity.ok(count);
    }
}
