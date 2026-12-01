package Repository.pcbuild;

import Model.PcBuild;
import Model.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PcBuildRepository extends JpaRepository<PcBuild, Integer> {
    @Query("select b from PcBuild b order by b.id desc")
    List<PcBuild> findAllNewestFirst();

    @Query("select b from PcBuild b where b.template = true or b.createdBy = :user order by b.id desc")
    List<PcBuild> findTemplatesOrOwnedBy(@Param("user") Users user);
}
