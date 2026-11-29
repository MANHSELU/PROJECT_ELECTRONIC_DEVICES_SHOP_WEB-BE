package Repository.quote;

import Model.QuoteLine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuoteLineRepository extends JpaRepository<QuoteLine, Integer> {
    @Query("select l from QuoteLine l where l.quote.id = :quoteId order by l.sortOrder asc, l.id asc")
    List<QuoteLine> findLinesOfQuote(@Param("quoteId") int quoteId);

    @Modifying(flushAutomatically = true)
    @Query("delete from QuoteLine l where l.quote.id = :quoteId")
    void deleteLinesOfQuote(@Param("quoteId") int quoteId);
}
