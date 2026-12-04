package Services.user;

import Util.InputRules;
import DTO.AddToCartDTO;
import DTO.GetProfileDTO;
import DTO.UpdateProfileDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.UserService;
import Mapper.UserMapper;
import Model.Products;
import Model.Shopping_Cart;
import Model.Users;
import Repository.product.ProductRepository;
import Repository.product.ShoppingCartRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class UserServiceImpl implements UserService {
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private UserMapper userMapper;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private ShoppingCartRepository shoppingCartRepository;

    @Override
    public GetProfileDTO getProfile(String email) {
        Users users = userRepository.FindByEmail(email);
        if(users == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return userMapper.toUserDTO(users);
    }

    @Override
    public void updateProfile(int user_id, UpdateProfileDTO updateProfileDTO) {
        Users users = userRepository.findById(user_id).orElseThrow(()  -> new AppException(ErrorCode.USER_NOT_EXISTED));
        updateProfileDTO.setUserName(InputRules.requireText(updateProfileDTO.getUserName(), "Họ tên", InputRules.MIN_NAME, InputRules.MAX_NAME));
        if (updateProfileDTO.getPhone() != null && !updateProfileDTO.getPhone().trim().isEmpty()) {
            updateProfileDTO.setPhone(InputRules.requirePhone(updateProfileDTO.getPhone()));
        }
        InputRules.optionalText(updateProfileDTO.getAddress(), "Địa chỉ", InputRules.MAX_LINE_TEXT);
        userMapper.toUserEntity(users,updateProfileDTO);
        userRepository.save(users);
    }

    @Override
    public void addToCart(int user_id, AddToCartDTO addToCartDTO) {
        Products products = productRepository.findById(addToCartDTO.getProduct_id()).orElseThrow(()-> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));
        Users users = userRepository.findById(user_id).orElseThrow(()-> new AppException(ErrorCode.USER_NOT_EXISTED));
        Shopping_Cart existShoppingCart = shoppingCartRepository.findByUsersAndProducts(users,products);
        if(existShoppingCart != null) {
            existShoppingCart.setQuantity(existShoppingCart.getQuantity() + 1);
            shoppingCartRepository.save(existShoppingCart);
            return;
        }
        Shopping_Cart newShoppingCart = userMapper.toShoppingCartEntity(products, users, addToCartDTO);
        shoppingCartRepository.save(newShoppingCart);
    }
}
