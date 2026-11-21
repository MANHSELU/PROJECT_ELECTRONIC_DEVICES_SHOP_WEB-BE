package Services.notification;

import DTO.NotificationDTO;
import DTO.NotificationPageDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.NotificationService;
import Mapper.NotificationMapper;
import Model.Notifications;
import Model.Users;
import Repository.notification.NotificationRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class NotificationServiceImpl implements NotificationService {
    private static final int MAX_SIZE = 50;

    @Autowired
    private NotificationRepository notificationRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private NotificationMapper notificationMapper;

    @Override
    public void notifyUser(Users user, String title, String message, String link) {
        // Lỗi tạo thông báo không được làm hỏng thao tác chính
        try {
            Notifications notification = new Notifications();
            notification.setUsers(user);
            notification.setTitle(title);
            notification.setMessage(message);
            notification.setLink(link);
            notification.setIs_read(false);
            notification.setCreated_at(LocalDateTime.now());
            notificationRepository.save(notification);
        } catch (Exception ex) {
            System.out.println("Không tạo được thông báo: " + ex.getMessage());
        }
    }

    @Override
    public void notifyAllAdmins(String title, String message, String link) {
        try {
            List<Users> admins = userRepository.findByRole(Users.Role.ADMIN);
            for (Users admin : admins) {
                notifyUser(admin, title, message, link);
            }
        } catch (Exception ex) {
            System.out.println("Không tạo được thông báo cho admin: " + ex.getMessage());
        }
    }

    @Override
    public NotificationPageDTO getMyNotifications(String email, int page, int size) {
        if (page < 0 || size < 1) {
            throw new AppException(ErrorCode.NOTIFICATION_PAGING_INVALID);
        }
        if (size > MAX_SIZE) {
            size = MAX_SIZE;
        }
        Users user = userRepository.findByEmail(email);
        // Lấy một trang thông báo mới nhất của chính người dùng
        Page<Notifications> result = notificationRepository.findByUser(user.getUser_id(), PageRequest.of(page, size));
        List<NotificationDTO> items = new ArrayList<>();
        for (Notifications notification : result.getContent()) {
            items.add(notificationMapper.toDTO(notification));
        }
        NotificationPageDTO dto = new NotificationPageDTO();
        dto.setItems(items);
        dto.setUnreadCount(notificationRepository.countUnread(user.getUser_id()));
        dto.setPage(page);
        dto.setSize(size);
        dto.setTotalElements(result.getTotalElements());
        dto.setTotalPages(result.getTotalPages());
        return dto;
    }

    @Override
    public void markRead(String email, int notificationId) {
        Users user = userRepository.findByEmail(email);
        Notifications notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new AppException(ErrorCode.NOTIFICATION_NOT_FOUND));
        // Thông báo của người khác thì coi như không tồn tại
        if (notification.getUsers() == null || notification.getUsers().getUser_id() != user.getUser_id()) {
            throw new AppException(ErrorCode.NOTIFICATION_NOT_FOUND);
        }
        notification.setIs_read(true);
        notificationRepository.save(notification);
    }

    @Override
    public void markAllRead(String email) {
        Users user = userRepository.findByEmail(email);
        notificationRepository.markAllRead(user.getUser_id());
    }
}
