package Repository.quote;

import Model.Quote;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface QuoteRepository extends JpaRepository<Quote, Integer> {
    long countByQuoteCodeStartingWith(String prefix);

    Quote findByShareToken(String shareToken);

    @Query(value = "select q from Quote q where (:status is null or q.status = :status)"
            + " and (:keyword is null or lower(q.quoteCode) like :keyword or lower(q.customerName) like :keyword"
            + " or q.customerPhone like :keyword) order by q.id desc",
            countQuery = "select count(q) from Quote q where (:status is null or q.status = :status)"
                    + " and (:keyword is null or lower(q.quoteCode) like :keyword or lower(q.customerName) like :keyword"
                    + " or q.customerPhone like :keyword)")
    Page<Quote> search(@Param("status") Quote.Status status, @Param("keyword") String keyword, Pageable pageable);

    @Modifying(flushAutomatically = true)
    @Query("update Quote q set q.status = :expired where q.status = :sent and q.validUntil < :now")
    int expireOverdue(@Param("sent") Quote.Status sent, @Param("expired") Quote.Status expired,
                      @Param("now") LocalDateTime now);
}
