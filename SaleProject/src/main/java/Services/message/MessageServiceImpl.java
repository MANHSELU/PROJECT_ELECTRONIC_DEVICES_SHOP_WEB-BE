package Services.message;

import DTO.ConversationDTO;
import DTO.MessageDTO;
import DTO.UnreadCountDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.MessageService;
import Mapper.MessageMapper;
import Model.Messages;
import Model.Users;
import Repository.user.MessagesRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class MessageServiceImpl implements MessageService {
    private static final int MAX_CONTENT_LENGTH = 1000;

    @Autowired
    private MessagesRepository messagesRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private MessageMapper messageMapper;

    @Override
    @Transactional
    public List<MessageDTO> getMyMessages(String email) {
        Users member = findUserByEmail(email);
        // Khách mở hộp thoại thì các tin admin gửi coi như đã đọc
        messagesRepository.markReceivedAsRead(member.getUser_id());
        return buildMessageList(member.getUser_id(), member.getUser_id());
    }

    @Override
    public MessageDTO sendFromMember(String email, String content) {
        checkContent(content);
        Users member = findUserByEmail(email);
        // Người nhận là admin đầu tiên (user_id nhỏ nhất)
        Users admin = findFirstAdmin();
        Messages saved = saveMessage(member, admin, content);
        return messageMapper.toDTO(saved, member.getUser_id());
    }

    @Override
    public UnreadCountDTO getMyUnreadCount(String email) {
        Users member = findUserByEmail(email);
        long count = messagesRepository.countUnreadReceived(member.getUser_id());
        return new UnreadCountDTO(count);
    }

    @Override
    public List<ConversationDTO> getConversations() {
        List<Users> members = messagesRepository.findMembersWithMessages(Users.Role.MEMBER);
        List<ConversationDTO> result = new ArrayList<>();
        for (Users member : members) {
            result.add(buildConversation(member));
        }
        // Cuộc trò chuyện có tin mới nhất xếp trước
        result.sort((a, b) -> b.getLastAt().compareTo(a.getLastAt()));
        return result;
    }

    @Override
    @Transactional
    public List<MessageDTO> getConversationMessages(String adminEmail, int memberId) {
        Users admin = findUserByEmail(adminEmail);
        Users member = findMember(memberId);
        // Admin mở cuộc trò chuyện thì các tin của khách coi như đã đọc
        messagesRepository.markSentAsRead(member.getUser_id());
        return buildMessageList(member.getUser_id(), admin.getUser_id());
    }

    @Override
    public MessageDTO sendFromAdmin(String adminEmail, int memberId, String content) {
        checkContent(content);
        Users admin = findUserByEmail(adminEmail);
        Users member = findMember(memberId);
        Messages saved = saveMessage(admin, member, content);
        return messageMapper.toDTO(saved, admin.getUser_id());
    }

    @Override
    public UnreadCountDTO getAdminUnreadCount() {
        long count = messagesRepository.countUnreadFromMembers(Users.Role.MEMBER);
        return new UnreadCountDTO(count);
    }

    // Nơi duy nhất lưu tin nhắn, thời gian do server đặt
    private Messages saveMessage(Users sender, Users receiver, String content) {
        Messages message = new Messages();
        message.setSender(sender);
        message.setReciever(receiver);
        message.setContent(content.trim());
        message.setCreateAt(LocalDateTime.now());
        message.setRead(false);
        return messagesRepository.save(message);
    }

    // Kiểm tra nội dung: không rỗng/toàn khoảng trắng và tối đa 1000 ký tự
    private void checkContent(String content) {
        if (content == null || content.trim().isEmpty()) {
            throw new AppException(ErrorCode.MESSAGE_CONTENT_INVALID);
        }
        if (content.trim().length() > MAX_CONTENT_LENGTH) {
            throw new AppException(ErrorCode.MESSAGE_CONTENT_INVALID);
        }
    }

    // Lấy tin của khách memberId, fromMe tính theo người đang xem
    private List<MessageDTO> buildMessageList(int memberId, int viewerId) {
        List<Messages> messages = messagesRepository.findConversation(memberId);
        List<MessageDTO> result = new ArrayList<>();
        for (Messages message : messages) {
            result.add(messageMapper.toDTO(message, viewerId));
        }
        return result;
    }

    private ConversationDTO buildConversation(Users member) {
        List<Messages> latest = messagesRepository.findLatestOfUser(member.getUser_id(), PageRequest.of(0, 1));
        long unread = messagesRepository.countUnreadSentBy(member.getUser_id());
        return messageMapper.toConversationDTO(member, latest.get(0), unread);
    }

    private Users findUserByEmail(String email) {
        Users user = userRepository.findByEmail(email);
        if (user == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return user;
    }

    // Tìm khách theo id, không phải MEMBER thì coi như không tồn tại
    private Users findMember(int memberId) {
        Users member = userRepository.FindById(memberId);
        if (member == null || member.getRole() != Users.Role.MEMBER) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return member;
    }

    private Users findFirstAdmin() {
        List<Users> admins = messagesRepository.findAdminsOrdered(Users.Role.ADMIN);
        if (admins.isEmpty()) {
            throw new AppException(ErrorCode.MESSAGE_NO_ADMIN);
        }
        return admins.get(0);
    }
}
