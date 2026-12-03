package Services.admin;

import DTO.DashboardDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.DashboardService;
import Interface.SettingsService;
import Model.Order;
import Model.Products;
import Model.Users;
import Repository.product.DashboardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardServiceImpl implements DashboardService {
    @Autowired
    private DashboardRepository dashboardRepository;

    @Autowired
    private SettingsService settingsService;

    @Override
    public DashboardDTO getDashboard(int days) {
        // Kiểm tra số ngày hợp lệ
        if (days < 1 || days > 1825) {
            throw new AppException(ErrorCode.INVALID_DASHBOARD_DAYS);
        }
        LocalDate today = LocalDate.now();
        LocalDate startDate = today.minusDays(days - 1);
        LocalDateTime from = startDate.atStartOfDay();
        LocalDateTime to = today.plusDays(1).atStartOfDay();

        DashboardDTO dto = new DashboardDTO();
        dto.setRevenueByDay(buildRevenueByDay(startDate, days, from, to));
        dto.setOrdersByStatus(buildOrdersByStatus());
        dto.setTotals(buildTotals(from));
        dto.setTopProducts(buildTopProducts(from, to));
        dto.setLowStockProducts(buildLowStockProducts());
        return dto;
    }

    // Doanh thu chỉ tính đơn có paymentStatus = PAID, hoặc đơn COD đã giao (DELIVERED)
    private List<DashboardDTO.DailyRevenue> buildRevenueByDay(LocalDate startDate, int days,
                                                               LocalDateTime from, LocalDateTime to) {
        List<Order> orders = dashboardRepository.findRevenueOrders(from, to,
                Order.PaymentStatus.PAID, Order.PaymentMethod.COD, Order.PaymentMethod.CASH, Order.Status.DELIVERED);
        List<DashboardDTO.DailyRevenue> result = new ArrayList<>();
        // Duyệt từng ngày để ngày không có đơn vẫn có dòng 0
        for (int i = 0; i < days; i++) {
            LocalDate day = startDate.plusDays(i);
            BigDecimal revenue = BigDecimal.ZERO;
            long count = 0;
            for (Order order : orders) {
                if (order.getCreatedAt().toLocalDate().equals(day)) {
                    revenue = revenue.add(order.getTotal_price());
                    count++;
                }
            }
            result.add(new DashboardDTO.DailyRevenue(day, revenue, count));
        }
        return result;
    }

    // Đếm đơn theo trạng thái, trạng thái nào chưa có đơn thì để 0
    private Map<String, Long> buildOrdersByStatus() {
        Map<String, Long> result = new LinkedHashMap<>();
        for (Order.Status status : Order.Status.values()) {
            result.put(status.name(), 0L);
        }
        List<Object[]> rows = dashboardRepository.countOrdersByStatus();
        for (Object[] row : rows) {
            Order.Status status = (Order.Status) row[0];
            Long count = (Long) row[1];
            result.put(status.name(), count);
        }
        return result;
    }

    // Tổng doanh thu và tổng đơn tính trên toàn bộ thời gian
    private DashboardDTO.Totals buildTotals(LocalDateTime from) {
        List<Order> paidOrders = dashboardRepository.findAllRevenueOrders(
                Order.PaymentStatus.PAID, Order.PaymentMethod.COD, Order.PaymentMethod.CASH, Order.Status.DELIVERED);
        BigDecimal totalRevenue = BigDecimal.ZERO;
        for (Order order : paidOrders) {
            totalRevenue = totalRevenue.add(order.getTotal_price());
        }
        long totalOrders = dashboardRepository.count();
        long totalCustomers = dashboardRepository.countUsersByRole(Users.Role.MEMBER);
        long newCustomers = dashboardRepository.countNewUsers(Users.Role.MEMBER, from);
        return new DashboardDTO.Totals(totalRevenue, totalOrders, totalCustomers, newCustomers);
    }

    // Top 5 sản phẩm bán chạy, bỏ qua đơn đã hủy
    private List<DashboardDTO.TopProduct> buildTopProducts(LocalDateTime from, LocalDateTime to) {
        List<Object[]> rows = dashboardRepository.findTopProducts(from, to,
                Order.Status.CANCELLED, PageRequest.of(0, 5));
        List<DashboardDTO.TopProduct> result = new ArrayList<>();
        for (Object[] row : rows) {
            int id = ((Number) row[0]).intValue();
            long sold = ((Number) row[3]).longValue();
            BigDecimal revenue = new BigDecimal(row[4].toString());
            result.add(new DashboardDTO.TopProduct(id, (String) row[1], (String) row[2], sold, revenue));
        }
        return result;
    }

    // Tối đa 10 sản phẩm có tồn kho <= ngưỡng cấu hình
    private List<DashboardDTO.LowStockProduct> buildLowStockProducts() {
        List<Products> products = dashboardRepository.findLowStock(settingsService.getLowStockThreshold(), PageRequest.of(0, 10));
        List<DashboardDTO.LowStockProduct> result = new ArrayList<>();
        for (Products p : products) {
            result.add(new DashboardDTO.LowStockProduct(
                    p.getProduct_id(), p.getProduct_name(), p.getSku(), p.getQuantity()));
        }
        return result;
    }
}
