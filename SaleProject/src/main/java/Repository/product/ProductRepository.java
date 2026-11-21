package Repository.product;

import Model.Products;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ProductRepository extends JpaRepository<Products, Integer>, JpaSpecificationExecutor<Products> {
    @Query(value = "select * from Products where product_id = :product_id",nativeQuery = true)
    Products FindById(@Param("product_id") int  product_id);

    // Trừ kho có điều kiện: trả về 0 nếu không đủ hàng
    @Modifying
    @Query("update Products p set p.quantity = p.quantity - :qty where p.product_id = :id and p.quantity >= :qty")
    int decreaseStock(@Param("id") int id, @Param("qty") int qty);

    // Cộng lại kho khi hủy đơn
    @Modifying
    @Query("update Products p set p.quantity = p.quantity + :qty where p.product_id = :id")
    int increaseStock(@Param("id") int id, @Param("qty") int qty);
}