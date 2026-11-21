package Mapper;

import DTO.AddToCartDTO;
import DTO.GetProfileDTO;
import DTO.UpdateProfileDTO;
import Model.Products;
import Model.Shopping_Cart;
import Model.Users;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class UserMapper {
    @Autowired
    private UserRepository  userRepository;

    public GetProfileDTO toUserDTO (Users user) {
    return  new GetProfileDTO(
            user.getEmail(),
            user.getUser_name(),
            GetProfileDTO.Role.valueOf(user.getRole().name()),
            user.getAddress(),
            user.getPhone()
    );
    }

    public void toUserEntity (Users users, UpdateProfileDTO updateProfileDTO) {
        users.setUser_name(updateProfileDTO.getUserName());
        users.setAddress(updateProfileDTO.getAddress());
        users.setPhone(updateProfileDTO.getPhone());
    }

    public Shopping_Cart toShoppingCartEntity (Products products, Users users,AddToCartDTO addToCartDTO) {
        Shopping_Cart shopping_cart = new Shopping_Cart();
        shopping_cart.setProducts(products);
        shopping_cart.setUsers(users);
        shopping_cart.setDate_add(LocalDateTime.now());
        shopping_cart.setQuantity(1);
        return shopping_cart;
    }
}
