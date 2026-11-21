package Util;

import Model.Order;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

// Tạo điều kiện lọc đơn hàng cho admin, tham số nào có thì thêm điều kiện đó
public class OrderSpecs {

    public static Specification<Order> search(Order.Status status, String keyword, LocalDate fromDate, LocalDate toDate) {
        return (root, query, cb) -> {
            List<Predicate> conditions = new ArrayList<>();
            // Lọc theo trạng thái
            if (status != null) {
                conditions.add(cb.equal(root.get("status"), status));
            }
            // Tìm theo mã đơn hoặc số điện thoại
            if (keyword != null && !keyword.trim().isEmpty()) {
                String like = "%" + keyword.trim().toLowerCase() + "%";
                Predicate byCode = cb.like(cb.lower(root.get("orderCode")), like);
                Predicate byPhone = cb.like(root.get("receiverPhone"), like);
                conditions.add(cb.or(byCode, byPhone));
            }
            // Lọc theo khoảng ngày tạo
            if (fromDate != null) {
                LocalDateTime start = fromDate.atStartOfDay();
                conditions.add(cb.greaterThanOrEqualTo(root.<LocalDateTime>get("createdAt"), start));
            }
            if (toDate != null) {
                LocalDateTime end = toDate.plusDays(1).atStartOfDay();
                conditions.add(cb.lessThan(root.<LocalDateTime>get("createdAt"), end));
            }
            return cb.and(conditions.toArray(new Predicate[0]));
        };
    }
}
