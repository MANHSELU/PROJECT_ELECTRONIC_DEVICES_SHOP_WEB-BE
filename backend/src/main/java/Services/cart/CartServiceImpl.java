package Services.cart;

import DTO.CartDTO;
import DTO.CartItemDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.CartService;
import Mapper.CartMapper;
import Model.PriceTier;
import Model.Products;
import Model.Shopping_Cart;
import Model.Users;
import Repository.product.PriceTierRepository;
import Repository.product.ProductRepository;
import Repository.product.ShoppingCartRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class CartServiceImpl implements CartService {
    @Autowired
    private ShoppingCartRepository shoppingCartRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PriceTierRepository priceTierRepository;
    @Autowired
    private CartMapper cartMapper;

    @Override
    @Transactional(readOnly = true)
    public CartDTO getCart(String email) {
        Users user = findUser(email);
        List<Shopping_Cart> carts = shoppingCartRepository.FindListByUser_Id(user.getUser_id());
        List<CartItemDTO> items = new ArrayList<>();
        for (Shopping_Cart cart : carts) {
            List<PriceTier> tiers = priceTierRepository.findByProductOrderByMinQtyAsc(cart.getProducts());
            items.add(cartMapper.toCartItemDTO(cart, tiers));
        }
        return cartMapper.toCartDTO(items);
    }

    @Override
    @Transactional
    public void addItem(String email, int productId, int quantity) {
        checkQuantity(quantity);
        Users user = findUser(email);
        Products product = productRepository.findById(productId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));
        Shopping_Cart cart = shoppingCartRepository.findByUsersAndProducts(user, product);
        // Nếu đã có trong giỏ thì cộng dồn số lượng
        if (cart == null) {
            cart = new Shopping_Cart();
            cart.setUsers(user);
            cart.setProducts(product);
            cart.setDate_add(LocalDateTime.now());
            cart.setQuantity(0);
            // Thêm mới mà ít hơn MOQ thì tự nâng lên MOQ
            if (quantity < product.getMin_order_qty()) {
                quantity = product.getMin_order_qty();
            }
        }
        int newQuantity = cart.getQuantity() + quantity;
        checkStock(product, newQuantity);
        cart.setQuantity(newQuantity);
        shoppingCartRepository.save(cart);
    }

    @Override
    @Transactional
    public void updateItem(String email, int cartItemId, int quantity) {
        checkQuantity(quantity);
        Shopping_Cart cart = findOwnCartItem(email, cartItemId);
        // Sửa số lượng xuống dưới MOQ thì báo lỗi
        if (quantity < cart.getProducts().getMin_order_qty()) {
            throw new AppException(ErrorCode.CART_BELOW_MIN_ORDER);
        }
        checkStock(cart.getProducts(), quantity);
        cart.setQuantity(quantity);
        shoppingCartRepository.save(cart);
    }

    @Override
    @Transactional
    public void removeItem(String email, int cartItemId) {
        Shopping_Cart cart = findOwnCartItem(email, cartItemId);
        shoppingCartRepository.delete(cart);
    }

    @Override
    @Transactional
    public void clearCart(String email) {
        Users user = findUser(email);
        List<Shopping_Cart> carts = shoppingCartRepository.FindListByUser_Id(user.getUser_id());
        shoppingCartRepository.deleteAll(carts);
    }

    // Tìm user theo email lấy từ token
    private Users findUser(String email) {
        Users user = userRepository.findByEmail(email);
        if (user == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return user;
    }

    // Chỉ cho thao tác dòng giỏ hàng của chính mình, không thì báo không tìm thấy
    private Shopping_Cart findOwnCartItem(String email, int cartItemId) {
        Users user = findUser(email);
        Shopping_Cart cart = shoppingCartRepository.findById(cartItemId)
                .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_FOUND));
        if (cart.getUsers().getUser_id() != user.getUser_id()) {
            throw new AppException(ErrorCode.CART_ITEM_NOT_FOUND);
        }
        return cart;
    }

    private void checkQuantity(int quantity) {
        if (quantity < 1) {
            throw new AppException(ErrorCode.CART_QUANTITY_INVALID);
        }
    }

    // Số lượng trong giỏ không được vượt quá tồn kho
    private void checkStock(Products product, int quantity) {
        if (quantity > product.getQuantity()) {
            throw new AppException(ErrorCode.CART_QUANTITY_EXCEEDS_STOCK);
        }
    }
}
