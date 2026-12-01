package Repository.pcbuild;

import Model.Products;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PcPartRepository extends JpaRepository<Products, Integer> {
    @Query("select p from Products p where p.is_active = true and p.category.category_id in :categoryIds "
            + "and (lower(p.product_name) like lower(concat('%', :keyword, '%')) "
            + "or lower(p.sku) like lower(concat('%', :keyword, '%'))) "
            + "order by p.product_name asc")
    List<Products> findActiveParts(@Param("categoryIds") List<Integer> categoryIds,
                                   @Param("keyword") String keyword);
}
