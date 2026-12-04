package Services.user;

import Util.InputRules;
import DTO.AddressDTO;
import DTO.AddressRequestDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.AddressService;
import Mapper.AddressMapper;
import Model.Address;
import Model.Users;
import Repository.user.AddressRepository;
import Repository.user.UserRepository;
import Util.OrderStatusRules;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AddressServiceImpl implements AddressService {
    private static final int MAX_ADDRESSES = 10;

    @Autowired
    private AddressRepository addressRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private AddressMapper addressMapper;

    @Override
    @Transactional(readOnly = true)
    public List<AddressDTO> getMyAddresses(String email) {
        Users user = findUser(email);
        return addressMapper.toDTOList(addressRepository.findByUserSorted(user.getUser_id()));
    }

    @Override
    @Transactional
    public AddressDTO createAddress(String email, AddressRequestDTO request) {
        Users user = findUser(email);
        // Kiểm tra dữ liệu và giới hạn số địa chỉ
        checkReceiverName(request.getReceiverName());
        checkAddressLine(request.getAddressLine());
        checkPhone(request.getPhone());
        long count = addressRepository.countByUser(user.getUser_id());
        if (count >= MAX_ADDRESSES) {
            throw new AppException(ErrorCode.ADDRESS_LIMIT_REACHED);
        }
        Address address = new Address();
        address.setUser(user);
        address.setReceiverName(request.getReceiverName().trim());
        address.setPhone(request.getPhone().trim());
        address.setAddressLine(request.getAddressLine().trim());
        address.setCreatedAt(LocalDateTime.now());
        // Địa chỉ đầu tiên luôn là mặc định
        boolean wantDefault = request.getIsDefault() != null && request.getIsDefault();
        if (count == 0 || wantDefault) {
            clearDefault(user.getUser_id());
            address.setDefault(true);
        }
        return addressMapper.toDTO(addressRepository.save(address));
    }

    @Override
    @Transactional
    public AddressDTO updateAddress(String email, int id, AddressRequestDTO request) {
        Users user = findUser(email);
        Address address = findMyAddress(user, id);
        // Chỉ sửa trường nào được gửi lên
        if (request.getReceiverName() != null) {
            checkReceiverName(request.getReceiverName());
            address.setReceiverName(request.getReceiverName().trim());
        }
        if (request.getAddressLine() != null) {
            checkAddressLine(request.getAddressLine());
            address.setAddressLine(request.getAddressLine().trim());
        }
        if (request.getPhone() != null) {
            checkPhone(request.getPhone());
            address.setPhone(request.getPhone().trim());
        }
        if (request.getIsDefault() != null && request.getIsDefault() && !address.isDefault()) {
            clearDefault(user.getUser_id());
            address.setDefault(true);
        }
        return addressMapper.toDTO(addressRepository.save(address));
    }

    @Override
    @Transactional
    public void deleteAddress(String email, int id) {
        Users user = findUser(email);
        Address address = findMyAddress(user, id);
        boolean wasDefault = address.isDefault();
        addressRepository.delete(address);
        addressRepository.flush();
        // Xóa địa chỉ mặc định thì địa chỉ cũ nhất còn lại thành mặc định
        if (wasDefault) {
            promoteOldest(user.getUser_id());
        }
    }

    @Override
    @Transactional
    public AddressDTO setDefault(String email, int id) {
        Users user = findUser(email);
        Address address = findMyAddress(user, id);
        if (!address.isDefault()) {
            clearDefault(user.getUser_id());
            address.setDefault(true);
            addressRepository.save(address);
        }
        return addressMapper.toDTO(address);
    }

    private void promoteOldest(int userId) {
        List<Address> remaining = addressRepository.findByUserSorted(userId);
        Address oldest = null;
        for (Address item : remaining) {
            if (oldest == null || item.getCreatedAt().isBefore(oldest.getCreatedAt())) {
                oldest = item;
            }
        }
        if (oldest != null) {
            oldest.setDefault(true);
            addressRepository.save(oldest);
        }
    }

    private void clearDefault(int userId) {
        List<Address> all = addressRepository.findByUserSorted(userId);
        for (Address item : all) {
            if (item.isDefault()) {
                item.setDefault(false);
                addressRepository.save(item);
            }
        }
    }

    private void checkNotBlank(String text) {
        if (text == null || text.trim().isEmpty()) {
            throw new AppException(ErrorCode.ADDRESS_INVALID_FIELD);
        }
    }

    private void checkReceiverName(String name) {
        checkNotBlank(name);
        InputRules.requireText(name, "Tên người nhận", InputRules.MIN_NAME, InputRules.MAX_NAME);
    }

    private void checkAddressLine(String line) {
        checkNotBlank(line);
        InputRules.requireText(line, "Địa chỉ", InputRules.MIN_ADDRESS, InputRules.MAX_LINE_TEXT);
    }

    private void checkPhone(String phone) {
        if (phone == null || !OrderStatusRules.isValidPhone(phone.trim())) {
            throw new AppException(ErrorCode.ADDRESS_INVALID_PHONE);
        }
    }

    // Địa chỉ của người khác coi như không tồn tại
    private Address findMyAddress(Users user, int id) {
        Address address = addressRepository.findById(id).orElse(null);
        if (address == null || address.getUser().getUser_id() != user.getUser_id()) {
            throw new AppException(ErrorCode.ADDRESS_NOT_FOUND);
        }
        return address;
    }

    private Users findUser(String email) {
        Users user = userRepository.findByEmail(email);
        if (user == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return user;
    }
}
