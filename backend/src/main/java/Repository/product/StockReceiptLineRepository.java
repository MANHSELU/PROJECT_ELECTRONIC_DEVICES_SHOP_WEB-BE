package Repository.product;

import Model.StockReceiptLine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockReceiptLineRepository extends JpaRepository<StockReceiptLine, Integer> {
    @Query("select l from StockReceiptLine l where l.receipt.id = :receiptId order by l.id asc")
    List<StockReceiptLine> findAllOfReceipt(@Param("receiptId") int receiptId);

    @Modifying
    @Query("delete from StockReceiptLine l where l.receipt.id = :receiptId")
    int deleteAllOfReceipt(@Param("receiptId") int receiptId);
}
