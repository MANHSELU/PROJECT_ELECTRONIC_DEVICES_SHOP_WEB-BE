package Util;

import java.math.BigDecimal;
import Model.Order;
import Model.Users;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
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
            // Đơn mới nhất lên đầu
            sortNewestFirst(root, query, cb);
            return cb.and(conditions.toArray(new Predicate[0]));
        };
    }

    public static Specification<Order> needRefund() {
        return (root, query, cb) -> {
            Predicate cancelled = cb.equal(root.get("status"), Order.Status.CANCELLED);
            Predicate notRefunded = cb.notEqual(root.get("paymentStatus"), Order.PaymentStatus.REFUNDED);
            Predicate paidFull = cb.equal(root.get("paymentStatus"), Order.PaymentStatus.PAID);
            Predicate paidSome = cb.greaterThan(root.<BigDecimal>get("paidAmount"), BigDecimal.ZERO);
            Predicate oldDeposit = cb.and(cb.isNull(root.get("paidAmount")),
                    cb.greaterThan(root.<BigDecimal>get("depositAmount"), BigDecimal.ZERO));
            return cb.and(cancelled, notRefunded, cb.or(paidFull, paidSome, oldDeposit));
        };
    }

    // Các đơn của một người dùng, mới nhất lên đầu
    public static Specification<Order> forUser(Users user) {
        return (root, query, cb) -> {
            sortNewestFirst(root, query, cb);
            return cb.equal(root.get("users"), user);
        };
    }

    // Sắp xếp bằng Criteria API, vì Sort của Spring Data hiểu sai dấu _ trong tên order_id.
    // Câu đếm tổng số dòng thì không được có ORDER BY.
    private static void sortNewestFirst(Root<Order> root, CriteriaQuery<?> query, jakarta.persistence.criteria.CriteriaBuilder cb) {
        if (query.getResultType() == Long.class || query.getResultType() == long.class) {
            return;
        }
        query.orderBy(cb.desc(root.get("order_id")));
    }
}
