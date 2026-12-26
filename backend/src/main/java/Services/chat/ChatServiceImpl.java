package Services.chat;

import DTO.ChatMemberDTO;
import DTO.ChatMessageDTO;
import DTO.ChatRoomDTO;
import DTO.ChatStaffDTO;
import DTO.GroupChatRequestDTO;
import DTO.UnreadCountDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.ChatService;
import Model.ChatMember;
import Model.ChatMessage;
import Model.ChatRoom;
import Model.Users;
import Repository.chat.ChatMemberRepository;
import Repository.chat.ChatMessageRepository;
import Repository.chat.ChatRoomRepository;
import Repository.user.UserRepository;
import Util.InputRules;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class ChatServiceImpl implements ChatService {
    private static final int MAX_MEMBERS = 50;
    private static final int MAX_MESSAGES = 200;
    private static final int MAX_MESSAGE_LENGTH = 1000;

    @Autowired
    private ChatRoomRepository roomRepository;
    @Autowired
    private ChatMemberRepository memberRepository;
    @Autowired
    private ChatMessageRepository messageRepository;
    @Autowired
    private UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public List<ChatStaffDTO> listStaff(String email) {
        Users me = findStaff(email);
        List<ChatStaffDTO> result = new ArrayList<>();
        addStaffOfRole(result, Users.Role.ADMIN, me);
        addStaffOfRole(result, Users.Role.SALE, me);
        addStaffOfRole(result, Users.Role.TECHNICIAN, me);
        return result;
    }

    @Override
    @Transactional
    public ChatRoomDTO openDirect(String email, Integer userId) {
        Users me = findStaff(email);
        if (userId == null || userId == me.getUser_id()) {
            throw new AppException(ErrorCode.CHAT_STAFF_INVALID);
        }
        Users other = findActiveStaffById(userId);
        int low = Math.min(me.getUser_id(), other.getUser_id());
        int high = Math.max(me.getUser_id(), other.getUser_id());
        String key = low + "-" + high;
        ChatRoom room = roomRepository.findByDirectKey(key);
        if (room == null) {
            room = new ChatRoom();
            room.setType(ChatRoom.Type.DIRECT);
            room.setDirectKey(key);
            room.setCreatedBy(me);
            room.setCreatedAt(LocalDateTime.now());
            roomRepository.save(room);
            addMember(room, me);
            addMember(room, other);
        }
        return toRoomDTO(room, me);
    }

    @Override
    @Transactional
    public ChatRoomDTO createGroup(String email, GroupChatRequestDTO request) {
        Users me = findStaff(email);
        if (request == null || request.getMemberIds() == null) {
            throw new AppException(ErrorCode.CHAT_GROUP_INVALID);
        }
        String name = InputRules.requireText(request.getName(), "Tên nhóm", 2, InputRules.MAX_NAME);
        List<Users> others = new ArrayList<>();
        for (Integer memberId : request.getMemberIds()) {
            if (memberId == null || memberId == me.getUser_id() || containsUser(others, memberId)) {
                continue;
            }
            others.add(findActiveStaffById(memberId));
        }
        if (others.isEmpty() || others.size() + 1 > MAX_MEMBERS) {
            throw new AppException(ErrorCode.CHAT_GROUP_INVALID);
        }
        ChatRoom room = new ChatRoom();
        room.setType(ChatRoom.Type.GROUP);
        room.setName(name);
        room.setCreatedBy(me);
        room.setCreatedAt(LocalDateTime.now());
        roomRepository.save(room);
        addMember(room, me);
        for (Users other : others) {
            addMember(room, other);
        }
        return toRoomDTO(room, me);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ChatRoomDTO> listRooms(String email) {
        Users me = findStaff(email);
        List<ChatRoomDTO> rooms = new ArrayList<>();
        for (ChatMember member : memberRepository.findOfUser(me.getUser_id())) {
            rooms.add(toRoomDTO(member.getRoom(), me));
        }
        sortByLastActivity(rooms);
        return rooms;
    }

    @Override
    @Transactional
    public List<ChatMessageDTO> getMessages(String email, int roomId) {
        Users me = findStaff(email);
        ChatMember member = findMembership(roomId, me);
        List<ChatMessage> latest = messageRepository.findLatest(roomId, PageRequest.of(0, MAX_MESSAGES));
        List<ChatMessageDTO> result = new ArrayList<>();
        for (int i = latest.size() - 1; i >= 0; i--) {
            result.add(toMessageDTO(latest.get(i), me));
        }
        if (!latest.isEmpty() && latest.get(0).getId() > member.getLastReadId()) {
            member.setLastReadId(latest.get(0).getId());
            memberRepository.save(member);
        }
        return result;
    }

    @Override
    @Transactional
    public ChatMessageDTO send(String email, int roomId, String content) {
        Users me = findStaff(email);
        ChatMember member = findMembership(roomId, me);
        String text = content;
        if (text != null) {
            text = text.trim();
        }
        if (text == null || text.isEmpty() || text.length() > MAX_MESSAGE_LENGTH) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_INVALID);
        }
        ChatMessage message = new ChatMessage();
        message.setRoom(member.getRoom());
        message.setSender(me);
        message.setContent(text);
        message.setCreatedAt(LocalDateTime.now());
        messageRepository.save(message);
        member.setLastReadId(message.getId());
        memberRepository.save(member);
        return toMessageDTO(message, me);
    }

    @Override
    @Transactional
    public ChatRoomDTO addMembers(String email, int roomId, List<Integer> userIds) {
        Users me = findStaff(email);
        ChatMember member = findMembership(roomId, me);
        ChatRoom room = member.getRoom();
        checkOwnerOfGroup(room, me);
        if (userIds == null || userIds.isEmpty()) {
            throw new AppException(ErrorCode.CHAT_GROUP_INVALID);
        }
        List<ChatMember> current = memberRepository.findOfRoom(roomId);
        int total = current.size();
        for (Integer userId : userIds) {
            if (userId == null || isMemberOf(current, userId)) {
                continue;
            }
            Users user = findActiveStaffById(userId);
            addMember(room, user);
            total = total + 1;
            if (total > MAX_MEMBERS) {
                throw new AppException(ErrorCode.CHAT_GROUP_INVALID);
            }
        }
        return toRoomDTO(room, me);
    }

    @Override
    @Transactional
    public ChatRoomDTO removeMember(String email, int roomId, int userId) {
        Users me = findStaff(email);
        ChatMember mine = findMembership(roomId, me);
        ChatRoom room = mine.getRoom();
        checkOwnerOfGroup(room, me);
        if (userId == me.getUser_id()) {
            throw new AppException(ErrorCode.CHAT_OWNER_CANNOT_LEAVE);
        }
        ChatMember target = memberRepository.findOne(roomId, userId);
        if (target == null) {
            throw new AppException(ErrorCode.CHAT_NOT_MEMBER);
        }
        memberRepository.delete(target);
        return toRoomDTO(room, me);
    }

    @Override
    @Transactional
    public void leave(String email, int roomId) {
        Users me = findStaff(email);
        ChatMember member = findMembership(roomId, me);
        ChatRoom room = member.getRoom();
        if (room.getType() == ChatRoom.Type.DIRECT) {
            throw new AppException(ErrorCode.CHAT_ROOM_FIXED);
        }
        if (room.getCreatedBy().getUser_id() == me.getUser_id()) {
            throw new AppException(ErrorCode.CHAT_OWNER_CANNOT_LEAVE);
        }
        memberRepository.delete(member);
    }

    @Override
    @Transactional(readOnly = true)
    public UnreadCountDTO getUnreadCount(String email) {
        Users me = findStaff(email);
        long total = 0;
        for (ChatMember member : memberRepository.findOfUser(me.getUser_id())) {
            total = total + messageRepository.countUnread(member.getRoom().getId(), member.getLastReadId(), me.getUser_id());
        }
        UnreadCountDTO dto = new UnreadCountDTO();
        dto.setCount(total);
        return dto;
    }

    private Users findStaff(String email) {
        Users user = userRepository.findByEmail(email);
        if (user == null || !isStaffRole(user.getRole())) {
            throw new AppException(ErrorCode.CHAT_STAFF_INVALID);
        }
        return user;
    }

    private Users findActiveStaffById(int userId) {
        Users user = userRepository.findById(userId).orElse(null);
        if (user == null || !isStaffRole(user.getRole()) || user.getStatus() != Users.Status.ACTIVE) {
            throw new AppException(ErrorCode.CHAT_STAFF_INVALID);
        }
        return user;
    }

    private boolean isStaffRole(Users.Role role) {
        return role == Users.Role.ADMIN || role == Users.Role.SALE || role == Users.Role.TECHNICIAN;
    }

    private void addStaffOfRole(List<ChatStaffDTO> result, Users.Role role, Users me) {
        for (Users user : userRepository.findByRole(role)) {
            if (user.getUser_id() == me.getUser_id() || user.getStatus() != Users.Status.ACTIVE) {
                continue;
            }
            ChatStaffDTO dto = new ChatStaffDTO();
            dto.setId(user.getUser_id());
            dto.setName(user.getUser_name());
            dto.setRole(user.getRole().name());
            result.add(dto);
        }
    }

    private ChatMember findMembership(int roomId, Users me) {
        ChatRoom room = roomRepository.findById(roomId).orElse(null);
        if (room == null) {
            throw new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND);
        }
        ChatMember member = memberRepository.findOne(roomId, me.getUser_id());
        if (member == null) {
            throw new AppException(ErrorCode.CHAT_NOT_MEMBER);
        }
        return member;
    }

    private void checkOwnerOfGroup(ChatRoom room, Users me) {
        if (room.getType() == ChatRoom.Type.DIRECT) {
            throw new AppException(ErrorCode.CHAT_ROOM_FIXED);
        }
        if (room.getCreatedBy().getUser_id() != me.getUser_id()) {
            throw new AppException(ErrorCode.CHAT_NOT_OWNER);
        }
    }

    private void addMember(ChatRoom room, Users user) {
        ChatMember member = new ChatMember();
        member.setRoom(room);
        member.setUser(user);
        member.setJoinedAt(LocalDateTime.now());
        memberRepository.save(member);
    }

    private boolean containsUser(List<Users> users, int userId) {
        for (Users user : users) {
            if (user.getUser_id() == userId) {
                return true;
            }
        }
        return false;
    }

    private boolean isMemberOf(List<ChatMember> members, int userId) {
        for (ChatMember member : members) {
            if (member.getUser().getUser_id() == userId) {
                return true;
            }
        }
        return false;
    }

    private ChatRoomDTO toRoomDTO(ChatRoom room, Users me) {
        ChatRoomDTO dto = new ChatRoomDTO();
        dto.setId(room.getId());
        dto.setType(room.getType().name());
        dto.setCreatorId(room.getCreatedBy().getUser_id());
        dto.setMyId(me.getUser_id());
        dto.setCanManage(room.getType() == ChatRoom.Type.GROUP && room.getCreatedBy().getUser_id() == me.getUser_id());

        List<ChatMemberDTO> members = new ArrayList<>();
        String directName = "";
        int myLastRead = 0;
        for (ChatMember member : memberRepository.findOfRoom(room.getId())) {
            ChatMemberDTO memberDTO = new ChatMemberDTO();
            memberDTO.setUserId(member.getUser().getUser_id());
            memberDTO.setName(member.getUser().getUser_name());
            memberDTO.setRole(member.getUser().getRole().name());
            members.add(memberDTO);
            if (member.getUser().getUser_id() == me.getUser_id()) {
                myLastRead = member.getLastReadId();
            } else {
                directName = member.getUser().getUser_name();
            }
        }
        dto.setMembers(members);
        if (room.getType() == ChatRoom.Type.DIRECT) {
            dto.setName(directName);
        } else {
            dto.setName(room.getName());
        }

        List<ChatMessage> latest = messageRepository.findLatest(room.getId(), PageRequest.of(0, 1));
        if (latest.isEmpty()) {
            dto.setLastMessage("");
            dto.setLastSenderName("");
            dto.setLastAt(room.getCreatedAt());
        } else {
            dto.setLastMessage(latest.get(0).getContent());
            dto.setLastSenderName(latest.get(0).getSender().getUser_name());
            dto.setLastAt(latest.get(0).getCreatedAt());
        }
        dto.setUnreadCount((int) messageRepository.countUnread(room.getId(), myLastRead, me.getUser_id()));
        return dto;
    }

    private ChatMessageDTO toMessageDTO(ChatMessage message, Users me) {
        ChatMessageDTO dto = new ChatMessageDTO();
        dto.setId(message.getId());
        dto.setContent(message.getContent());
        dto.setCreatedAt(message.getCreatedAt());
        dto.setFromMe(message.getSender().getUser_id() == me.getUser_id());
        dto.setSenderName(message.getSender().getUser_name());
        return dto;
    }

    private void sortByLastActivity(List<ChatRoomDTO> rooms) {
        for (int i = 0; i < rooms.size(); i++) {
            for (int j = i + 1; j < rooms.size(); j++) {
                if (rooms.get(j).getLastAt().isAfter(rooms.get(i).getLastAt())) {
                    ChatRoomDTO temp = rooms.get(i);
                    rooms.set(i, rooms.get(j));
                    rooms.set(j, temp);
                }
            }
        }
    }
}
