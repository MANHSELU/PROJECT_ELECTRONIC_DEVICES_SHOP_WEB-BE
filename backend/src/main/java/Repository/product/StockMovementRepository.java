package Repository.product;

import Model.StockMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, Integer> {
    @Query("select m from StockMovement m where m.product.product_id = :productId order by m.id desc")
    List<StockMovement> findAllOfProduct(@Param("productId") int productId);

    @Query(value = "select m from StockMovement m where m.product.product_id = :productId order by m.id desc",
            countQuery = "select count(m) from StockMovement m where m.product.product_id = :productId")
    Page<StockMovement> findPageOfProduct(@Param("productId") int productId, Pageable pageable);
}
