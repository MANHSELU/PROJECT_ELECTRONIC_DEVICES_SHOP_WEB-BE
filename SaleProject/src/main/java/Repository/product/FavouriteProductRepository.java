package Repository.product;

import Model.Favourite_Products;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FavouriteProductRepository extends JpaRepository<Favourite_Products, Integer> {
    @Query(value = "select * from Favourite_Products where user_id = :user_id and product_id = :product_id ",nativeQuery = true)
    Favourite_Products FindByUserIdAndProductId(@Param("user_id") int  user_id,@Param("product_id") int product_id);

    // Danh sách yêu thích của user, thêm sau xếp trước
    @Query("select f from Favourite_Products f where f.users.user_id = :userId order by f.favourite_product_id desc")
    List<Favourite_Products> findByUserId(@Param("userId") int userId);
}
