package Repository.product;

import Model.Voucher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface VoucherRepository extends JpaRepository<Voucher, Integer> {
    Voucher findByCode(String code);

    boolean existsByCode(String code);

    // Mới nhất lên đầu
    @Query(value = "select v from Voucher v order by v.id desc",
            countQuery = "select count(v) from Voucher v")
    Page<Voucher> findAllNewestFirst(Pageable pageable);

    // Tăng lượt dùng có điều kiện: trả về 0 nếu đã hết lượt
    @Modifying
    @Query("update Voucher v set v.usedCount = v.usedCount + 1 "
            + "where v.id = :id and (v.usageLimit is null or v.usedCount < v.usageLimit)")
    int increaseUsedCount(@Param("id") int id);

    // Trả lại lượt dùng khi hủy đơn, không để xuống dưới 0
    @Modifying
    @Query("update Voucher v set v.usedCount = v.usedCount - 1 where v.code = :code and v.usedCount > 0")
    int decreaseUsedCount(@Param("code") String code);

    @Query("select v from Voucher v where v.isActive = true "
            + "and (v.startAt is null or v.startAt <= :now) "
            + "and (v.endAt is null or v.endAt > :now) "
            + "and (v.usageLimit is null or v.usedCount < v.usageLimit) "
            + "order by case when v.endAt is null then 1 else 0 end, v.endAt asc, v.id asc")
    List<Voucher> findActiveVouchers(@Param("now") LocalDateTime now, Pageable pageable);
}
