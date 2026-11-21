package Repository.product;

import Model.PriceTier;
import Model.Products;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PriceTierRepository extends JpaRepository<PriceTier, Integer> {
    // Các bậc giá của sản phẩm, minQty tăng dần
    List<PriceTier> findByProductOrderByMinQtyAsc(Products product);

    void deleteByProduct(Products product);
}
