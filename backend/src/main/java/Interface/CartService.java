package Interface;

import DTO.CartDTO;

public interface CartService {
    CartDTO getCart(String email);
    void addItem(String email, int productId, int quantity);
    void updateItem(String email, int cartItemId, int quantity);
    void removeItem(String email, int cartItemId);
    void clearCart(String email);
}
