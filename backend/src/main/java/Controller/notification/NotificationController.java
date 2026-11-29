package Controller.notification;

import DTO.NotificationPageDTO;
import Interface.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
@PreAuthorize("hasAnyRole('MEMBER','ADMIN','SALE','TECHNICIAN')")
public class NotificationController {
    @Autowired
    private NotificationService notificationService;

    @GetMapping
    public ResponseEntity<NotificationPageDTO> getMyNotifications(Authentication authentication,
                                                                  @RequestParam(defaultValue = "0") int page,
                                                                  @RequestParam(defaultValue = "10") int size) {
        String email = (String) authentication.getPrincipal();
        return ResponseEntity.ok(notificationService.getMyNotifications(email, page, size));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> markRead(Authentication authentication, @PathVariable int id) {
        String email = (String) authentication.getPrincipal();
        notificationService.markRead(email, id);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllRead(Authentication authentication) {
        String email = (String) authentication.getPrincipal();
        notificationService.markAllRead(email);
        return ResponseEntity.ok().build();
    }
}
