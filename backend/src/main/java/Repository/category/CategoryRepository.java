package Repository.category;

import Model.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Integer> {
    @Query(value = "select * from Category where category_id = :category_id",nativeQuery = true)
    Category FindById(@Param("category_id") int  category_id);

    @Query("select c from Category c order by c.sort_order asc, c.category_name asc")
    List<Category> findAllSorted();

    List<Category> findByParent(Category parent);

    long countByParent(Category parent);

    boolean existsBySlug(String slug);

    @Query("select count(p) from Products p where p.category = :category")
    long countProducts(@Param("category") Category category);
}
