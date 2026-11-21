package Interface;

import DTO.FavouriteProductDTO;
import DTO.FavouriteToggleDTO;

import java.util.List;

public interface FavouriteService {
    FavouriteToggleDTO toggleFavourite(String email, int productId);
    List<FavouriteProductDTO> getFavourites(String email);
}
