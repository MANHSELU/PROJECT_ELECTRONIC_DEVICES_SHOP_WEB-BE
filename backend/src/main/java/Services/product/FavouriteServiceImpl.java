package Services.product;

import DTO.FavouriteProductDTO;
import DTO.FavouriteToggleDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.FavouriteService;
import Mapper.FavouriteMapper;
import Model.Favourite_Products;
import Model.Products;
import Model.Users;
import Repository.product.FavouriteProductRepository;
import Repository.product.ProductRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class FavouriteServiceImpl implements FavouriteService {
    @Autowired
    private FavouriteProductRepository favouriteProductRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private FavouriteMapper favouriteMapper;

    @Override
    @Transactional
    public FavouriteToggleDTO toggleFavourite(String email, int productId) {
        Users user = findUser(email);
        Products product = productRepository.FindById(productId);
        if (product == null) {
            throw new AppException(ErrorCode.PRODUCT_NOT_EXISTED);
        }
        // Đã yêu thích thì bỏ, chưa thì thêm
        Favourite_Products old = favouriteProductRepository.FindByUserIdAndProductId(user.getUser_id(), productId);
        if (old != null) {
            favouriteProductRepository.delete(old);
            return new FavouriteToggleDTO(false);
        }
        Favourite_Products favourite = new Favourite_Products();
        favourite.setUsers(user);
        favourite.setProducts(product);
        favouriteProductRepository.save(favourite);
        return new FavouriteToggleDTO(true);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FavouriteProductDTO> getFavourites(String email) {
        Users user = findUser(email);
        List<Favourite_Products> favourites = favouriteProductRepository.findByUserId(user.getUser_id());
        List<FavouriteProductDTO> result = new ArrayList<>();
        for (Favourite_Products favourite : favourites) {
            result.add(favouriteMapper.toDTO(favourite.getProducts()));
        }
        return result;
    }

    private Users findUser(String email) {
        Users user = userRepository.FindByEmail(email);
        if (user == null) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return user;
    }
}
