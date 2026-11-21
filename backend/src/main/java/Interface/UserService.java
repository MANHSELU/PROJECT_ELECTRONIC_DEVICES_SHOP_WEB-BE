package Interface;

import DTO.AddToCartDTO;
import DTO.GetProfileDTO;
import DTO.UpdateProfileDTO;

public interface UserService {
    GetProfileDTO getProfile(String email);
    void updateProfile(int user_id, UpdateProfileDTO updateProfileDTO);
    void addToCart(int user_id, AddToCartDTO addToCartDTO);
}
