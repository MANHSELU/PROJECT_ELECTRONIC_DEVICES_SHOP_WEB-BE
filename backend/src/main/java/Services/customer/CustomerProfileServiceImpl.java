package Services.customer;

import DTO.CustomerFollowUpDTO;
import DTO.CustomerNoteDTO;
import DTO.CustomerNoteRequestDTO;
import DTO.CustomerNoteUpdateDTO;
import DTO.CustomerOrderItemDTO;
import DTO.CustomerProfileDetailDTO;
import DTO.CustomerProfilePageDTO;
import DTO.CustomerProfileSummaryDTO;
import DTO.CustomerQuoteItemDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.CustomerProfileService;
import Mapper.CustomerProfileMapper;
import Model.CustomerNote;
import Model.Order;
import Model.Quote;
import Model.Users;
import Repository.customer.CustomerNoteRepository;
import Repository.customer.CustomerProfileRepository;
import Repository.user.UserRepository;
import Util.PhoneUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CustomerProfileServiceImpl implements CustomerProfileService {
    public static final String SORT_RECENT = "recent";
    public static final String SORT_SPENT = "spent";

    private static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_NOTE_LENGTH = 2000;
    private static final int QUOTE_EXPIRE_DAYS = 3;

    @Autowired
    private CustomerProfileRepository customerProfileRepository;

    @Autowired
    private CustomerNoteRepository customerNoteRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CustomerProfileMapper customerProfileMapper;

    @Override
    @Transactional(readOnly = true)
    public CustomerProfilePageDTO searchProfiles(String keyword, String sort, int page, int size) {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw new AppException(ErrorCode.CUSTOMER_PROFILE_PAGING_INVALID);
        }
        String sortType = SORT_RECENT;
        if (sort != null && !sort.trim().isEmpty()) {
            sortType = sort.trim();
        }
        if (!SORT_RECENT.equals(sortType) && !SORT_SPENT.equals(sortType)) {
            throw new AppException(ErrorCode.CUSTOMER_PROFILE_SORT_INVALID);
        }

        Map<String, CustomerGroup> groups = buildGroups();
        List<CustomerProfileSummaryDTO> matched = new ArrayList<>();
        for (CustomerGroup group : groups.values()) {
            CustomerProfileSummaryDTO summary = customerProfileMapper.toSummary(group);
            if (matchesKeyword(summary, keyword)) {
                matched.add(summary);
            }
        }
        if (SORT_SPENT.equals(sortType)) {
            matched.sort((first, second) -> compareBySpent(first, second));
        } else {
            matched.sort((first, second) -> compareByRecent(first, second));
        }
        return buildPage(matched, page, size);
    }

    @Override
    @Transactional(readOnly = true)
    public CustomerProfileDetailDTO getProfile(String key) {
        CustomerGroup group = findGroup(key);
        CustomerProfileDetailDTO dto = new CustomerProfileDetailDTO();
        dto.setInfo(customerProfileMapper.toSummary(group));
        dto.setStats(customerProfileMapper.toStats(group));

        List<CustomerOrderItemDTO> orders = new ArrayList<>();
        for (Order order : group.getOrders()) {
            orders.add(customerProfileMapper.toOrderItem(order));
        }
        dto.setOrders(orders);

        List<CustomerQuoteItemDTO> quotes = new ArrayList<>();
        for (Quote quote : group.getQuotes()) {
            quotes.add(customerProfileMapper.toQuoteItem(quote));
        }
        dto.setQuotes(quotes);

        List<CustomerNoteDTO> notes = new ArrayList<>();
        for (CustomerNote note : customerNoteRepository.findByCustomerKeyNewestFirst(group.getKey())) {
            notes.add(customerProfileMapper.toNoteDTO(note));
        }
        dto.setNotes(notes);
        return dto;
    }

    @Override
    @Transactional
    public CustomerNoteDTO addNote(String email, String key, CustomerNoteRequestDTO request) {
        if (request == null || request.getContent() == null || request.getContent().trim().isEmpty()) {
            throw new AppException(ErrorCode.CUSTOMER_NOTE_CONTENT_INVALID);
        }
        if (request.getContent().trim().length() > MAX_NOTE_LENGTH) {
            throw new AppException(ErrorCode.CUSTOMER_NOTE_CONTENT_INVALID);
        }
        CustomerGroup group = findGroup(key);
        Users currentUser = userRepository.findByEmail(email);

        CustomerNote note = new CustomerNote();
        note.setCustomerKey(group.getKey());
        note.setContent(request.getContent().trim());
        note.setFollowUpDate(request.getFollowUpDate());
        note.setDone(false);
        note.setCreatedBy(currentUser);
        note.setCreatedAt(LocalDateTime.now());
        customerNoteRepository.save(note);
        return customerProfileMapper.toNoteDTO(note);
    }

    @Override
    @Transactional
    public CustomerNoteDTO updateNote(String email, int noteId, CustomerNoteUpdateDTO request) {
        if (request == null || request.getDone() == null) {
            throw new AppException(ErrorCode.CUSTOMER_NOTE_DONE_REQUIRED);
        }
        CustomerNote note = customerNoteRepository.findById(noteId).orElse(null);
        if (note == null) {
            throw new AppException(ErrorCode.CUSTOMER_NOTE_NOT_FOUND);
        }
        Users currentUser = userRepository.findByEmail(email);
        if (!canEditNote(currentUser, note)) {
            throw new AppException(ErrorCode.CUSTOMER_NOTE_FORBIDDEN);
        }
        note.setDone(request.getDone());
        customerNoteRepository.save(note);
        return customerProfileMapper.toNoteDTO(note);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CustomerFollowUpDTO> getFollowUps(String email) {
        Users currentUser = userRepository.findByEmail(email);
        Integer staffId = null;
        if (currentUser.getRole() != Users.Role.ADMIN) {
            staffId = currentUser.getUser_id();
        }
        Map<String, CustomerGroup> groups = buildGroups();
        List<CustomerFollowUpDTO> result = new ArrayList<>();

        List<CustomerNote> notes = customerNoteRepository.findDueNotes(LocalDate.now(), staffId);
        for (CustomerNote note : notes) {
            CustomerGroup group = groups.get(note.getCustomerKey());
            result.add(customerProfileMapper.toNoteFollowUp(note, group));
        }

        LocalDateTime now = LocalDateTime.now();
        List<Quote> quotes = customerProfileRepository.findExpiringQuotes(Quote.Status.SENT, now,
                now.plusDays(QUOTE_EXPIRE_DAYS), staffId);
        for (Quote quote : quotes) {
            result.add(customerProfileMapper.toQuoteFollowUp(quote, getQuoteKey(quote)));
        }

        result.sort((first, second) -> first.getDueDate().compareTo(second.getDueDate()));
        return result;
    }

    private boolean canEditNote(Users currentUser, CustomerNote note) {
        if (currentUser.getRole() == Users.Role.ADMIN) {
            return true;
        }
        if (note.getCreatedBy() == null) {
            return false;
        }
        return note.getCreatedBy().getUser_id() == currentUser.getUser_id();
    }

    private CustomerGroup findGroup(String key) {
        String normalizedKey = normalizeKey(key);
        Map<String, CustomerGroup> groups = buildGroups();
        CustomerGroup group = groups.get(normalizedKey);
        if (group == null && normalizedKey.startsWith("u")) {
            group = findGroupByUserKey(groups, normalizedKey);
        }
        if (group == null && !normalizedKey.isEmpty()) {
            group = findGroupByContactPhone(groups, normalizedKey);
        }
        if (group == null) {
            throw new AppException(ErrorCode.CUSTOMER_PROFILE_NOT_FOUND);
        }
        return group;
    }

    private CustomerGroup findGroupByUserKey(Map<String, CustomerGroup> groups, String userKey) {
        int userId;
        try {
            userId = Integer.parseInt(userKey.substring(1));
        } catch (NumberFormatException e) {
            return null;
        }
        Users user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return null;
        }
        return groups.get(getUserKey(user));
    }

    private CustomerGroup findGroupByContactPhone(Map<String, CustomerGroup> groups, String phone) {
        for (CustomerGroup group : groups.values()) {
            for (Order order : group.getOrders()) {
                if (phone.equals(getOrderPhone(order))) {
                    return group;
                }
            }
            for (Quote quote : group.getQuotes()) {
                if (phone.equals(PhoneUtil.normalize(quote.getCustomerPhone()))) {
                    return group;
                }
            }
        }
        return null;
    }

    private String normalizeKey(String key) {
        if (key == null) {
            return "";
        }
        String trimmed = key.trim();
        if (trimmed.startsWith("u")) {
            return trimmed;
        }
        return PhoneUtil.normalize(trimmed);
    }

    private Map<String, CustomerGroup> buildGroups() {
        Map<String, CustomerGroup> groups = new LinkedHashMap<>();
        for (Users member : customerProfileRepository.findUsersByRole(Users.Role.MEMBER)) {
            getOrCreateUserGroup(groups, member);
        }
        for (Order order : customerProfileRepository.findAllOrdersNewestFirst()) {
            addOrderToGroups(groups, order);
        }
        for (Quote quote : customerProfileRepository.findAllQuotesNewestFirst()) {
            addQuoteToGroups(groups, quote);
        }
        return groups;
    }

    private String getUserKey(Users user) {
        String phone = PhoneUtil.normalize(user.getPhone());
        if (phone.isEmpty()) {
            return "u" + user.getUser_id();
        }
        return phone;
    }

    private String getOrderPhone(Order order) {
        String phone = PhoneUtil.normalize(order.getCustomerPhone());
        if (phone.isEmpty()) {
            phone = PhoneUtil.normalize(order.getReceiverPhone());
        }
        return phone;
    }

    private String getQuoteKey(Quote quote) {
        if (quote.getCustomer() != null) {
            return getUserKey(quote.getCustomer());
        }
        String phone = PhoneUtil.normalize(quote.getCustomerPhone());
        if (phone.isEmpty()) {
            return null;
        }
        return phone;
    }

    private CustomerGroup getOrCreateUserGroup(Map<String, CustomerGroup> groups, Users user) {
        String key = getUserKey(user);
        CustomerGroup group = groups.get(key);
        if (group == null) {
            group = new CustomerGroup(key);
            groups.put(key, group);
        }
        if (group.getUser() == null) {
            group.setUser(user);
            group.setName(user.getUser_name());
            group.setEmail(user.getEmail());
            if (!key.startsWith("u")) {
                group.setPhone(key);
            }
        }
        return group;
    }

    private CustomerGroup getOrCreatePhoneGroup(Map<String, CustomerGroup> groups, String phone, String name) {
        CustomerGroup group = groups.get(phone);
        if (group == null) {
            group = new CustomerGroup(phone);
            group.setPhone(phone);
            groups.put(phone, group);
        }
        if (isBlank(group.getName()) && !isBlank(name)) {
            group.setName(name);
        }
        return group;
    }

    private void addOrderToGroups(Map<String, CustomerGroup> groups, Order order) {
        CustomerGroup group;
        if (order.getUsers() != null) {
            group = getOrCreateUserGroup(groups, order.getUsers());
        } else {
            String phone = getOrderPhone(order);
            if (phone.isEmpty()) {
                return;
            }
            String name = order.getCustomerName();
            if (isBlank(name)) {
                name = order.getReceiverName();
            }
            group = getOrCreatePhoneGroup(groups, phone, name);
        }
        group.getOrders().add(order);
    }

    private void addQuoteToGroups(Map<String, CustomerGroup> groups, Quote quote) {
        CustomerGroup group;
        if (quote.getCustomer() != null) {
            group = getOrCreateUserGroup(groups, quote.getCustomer());
        } else {
            String phone = getQuoteKey(quote);
            if (phone == null) {
                return;
            }
            group = getOrCreatePhoneGroup(groups, phone, quote.getCustomerName());
        }
        group.getQuotes().add(quote);
    }

    private boolean matchesKeyword(CustomerProfileSummaryDTO summary, String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) {
            return true;
        }
        String text = keyword.trim().toLowerCase();
        if (summary.getName() != null && summary.getName().toLowerCase().contains(text)) {
            return true;
        }
        if (summary.getEmail() != null && summary.getEmail().toLowerCase().contains(text)) {
            return true;
        }
        String phoneText = PhoneUtil.normalize(text);
        if (phoneText.isEmpty() || summary.getPhone() == null) {
            return false;
        }
        return summary.getPhone().contains(phoneText);
    }

    private int compareByRecent(CustomerProfileSummaryDTO first, CustomerProfileSummaryDTO second) {
        LocalDateTime firstTime = first.getLastOrderAt();
        LocalDateTime secondTime = second.getLastOrderAt();
        if (firstTime == null && secondTime == null) {
            return compareByName(first, second);
        }
        if (firstTime == null) {
            return 1;
        }
        if (secondTime == null) {
            return -1;
        }
        return secondTime.compareTo(firstTime);
    }

    private int compareBySpent(CustomerProfileSummaryDTO first, CustomerProfileSummaryDTO second) {
        int result = second.getTotalSpent().compareTo(first.getTotalSpent());
        if (result != 0) {
            return result;
        }
        return compareByRecent(first, second);
    }

    private int compareByName(CustomerProfileSummaryDTO first, CustomerProfileSummaryDTO second) {
        String firstName = first.getName();
        String secondName = second.getName();
        if (firstName == null) {
            firstName = "";
        }
        if (secondName == null) {
            secondName = "";
        }
        return firstName.compareToIgnoreCase(secondName);
    }

    private CustomerProfilePageDTO buildPage(List<CustomerProfileSummaryDTO> all, int page, int size) {
        int start = page * size;
        int end = start + size;
        if (end > all.size()) {
            end = all.size();
        }
        List<CustomerProfileSummaryDTO> items = new ArrayList<>();
        for (int i = start; i < end; i++) {
            items.add(all.get(i));
        }
        CustomerProfilePageDTO dto = new CustomerProfilePageDTO();
        dto.setItems(items);
        dto.setPage(page);
        dto.setSize(size);
        dto.setTotalElements(all.size());
        int totalPages = all.size() / size;
        if (all.size() % size != 0) {
            totalPages++;
        }
        dto.setTotalPages(totalPages);
        return dto;
    }

    private boolean isBlank(String text) {
        return text == null || text.trim().isEmpty();
    }
}
