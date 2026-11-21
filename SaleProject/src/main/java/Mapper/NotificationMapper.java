package Mapper;

import DTO.NotificationDTO;
import Model.Notifications;
import org.springframework.stereotype.Component;

@Component
public class NotificationMapper {

    // Đổi thông báo sang DTO trả về cho client
    public NotificationDTO toDTO(Notifications notification) {
        NotificationDTO dto = new NotificationDTO();
        dto.setId(notification.getNotification_id());
        dto.setTitle(notification.getTitle());
        dto.setMessage(notification.getMessage());
        dto.setLink(notification.getLink());
        dto.setRead(notification.isIs_read());
        dto.setCreatedAt(notification.getCreated_at());
        return dto;
    }
}
