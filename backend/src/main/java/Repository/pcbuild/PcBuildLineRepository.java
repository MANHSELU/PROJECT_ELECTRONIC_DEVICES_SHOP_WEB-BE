package Repository.pcbuild;

import Model.PcBuild;
import Model.PcBuildLine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PcBuildLineRepository extends JpaRepository<PcBuildLine, Integer> {
    @Query("select l from PcBuildLine l where l.build = :build order by l.sortOrder asc")
    List<PcBuildLine> findLinesOfBuild(@Param("build") PcBuild build);

    @Modifying
    @Query("delete from PcBuildLine l where l.build = :build")
    void deleteLinesOfBuild(@Param("build") PcBuild build);
}
