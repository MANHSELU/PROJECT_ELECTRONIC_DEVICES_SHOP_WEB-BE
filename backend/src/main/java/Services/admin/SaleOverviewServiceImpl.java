package Services.admin;

import DTO.DashboardDTO;
import DTO.FollowUpQuoteDTO;
import DTO.OverviewKpiDTO;
import DTO.SaleOverviewDTO;
import DTO.StaffOptionDTO;
import Exceptions.AppException;
import Exceptions.ErrorCode;
import Interface.SaleOverviewService;
import Mapper.QuoteMapper;
import Mapper.SaleOverviewMapper;
import Model.Order;
import Model.Quote;
import Model.Users;
import Repository.product.SaleOverviewRepository;
import Repository.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SaleOverviewServiceImpl implements SaleOverviewService {
    public static final String PERIOD_7_DAYS = "7d";
    public static final String PERIOD_30_DAYS = "30d";
    public static final String PERIOD_THIS_MONTH = "this_month";
    public static final String PERIOD_LAST_MONTH = "last_month";

    private static final int TOP_PRODUCT_LIMIT = 5;
    private static final int FOLLOW_UP_LIMIT = 10;
    private static final String PERIOD_ONE_YEAR = "1y";
    private static final String PERIOD_FIVE_YEARS = "5y";

    @Autowired
    private SaleOverviewRepository saleOverviewRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SaleOverviewMapper saleOverviewMapper;

    @Autowired
    private QuoteMapper quoteMapper;

    @Override
    public SaleOverviewDTO getOverview(String email, String period, Integer staffId) {
        if (!isValidPeriod(period)) {
            throw new AppException(ErrorCode.OVERVIEW_PERIOD_INVALID);
        }
        Users currentUser = userRepository.findByEmail(email);
        Users staff = findStaffToShow(currentUser, staffId);

        LocalDate today = LocalDate.now();
        LocalDate startDate = getPeriodStart(period, today);
        LocalDate endDate = getPeriodEnd(period, today);
        long periodDays = ChronoUnit.DAYS.between(startDate, endDate);
        LocalDate previousStartDate = startDate.minusDays(periodDays);

        Integer scopeStaffId = null;
        if (staff != null) {
            scopeStaffId = staff.getUser_id();
        }

        List<Order> orders = saleOverviewRepository.findOrdersInRange(
                startDate.atStartOfDay(), endDate.atStartOfDay(), scopeStaffId);
        List<Order> previousOrders = saleOverviewRepository.findOrdersInRange(
                previousStartDate.atStartOfDay(), startDate.atStartOfDay(), scopeStaffId);
        List<Quote> quotes = saleOverviewRepository.findQuotesInRange(
                startDate.atStartOfDay(), endDate.atStartOfDay(), scopeStaffId);
        List<Quote> previousQuotes = saleOverviewRepository.findQuotesInRange(
                previousStartDate.atStartOfDay(), startDate.atStartOfDay(), scopeStaffId);

        SaleOverviewDTO dto = new SaleOverviewDTO();
        dto.setPeriod(period);
        dto.setFromDate(startDate);
        dto.setToDate(endDate.minusDays(1));
        dto.setPreviousFromDate(previousStartDate);
        dto.setPreviousToDate(startDate.minusDays(1));
        fillScope(dto, currentUser, staff);
        dto.setKpis(buildKpis(orders, quotes));
        dto.setPreviousKpis(buildKpis(previousOrders, previousQuotes));
        dto.setRevenueByDay(buildRevenueByDay(orders, startDate, periodDays));
        dto.setOrdersByStatus(buildOrdersByStatus(orders));
        dto.setTopProducts(buildTopProducts(startDate, endDate, scopeStaffId));
        dto.setQuotesByStatus(buildQuotesByStatus(quotes));
        dto.setFollowUpQuotes(buildFollowUpQuotes(scopeStaffId));
        return dto;
    }

    private boolean isValidPeriod(String period) {
        if (PERIOD_7_DAYS.equals(period) || PERIOD_30_DAYS.equals(period)) {
            return true;
        }
        if (PERIOD_ONE_YEAR.equals(period) || PERIOD_FIVE_YEARS.equals(period)) {
            return true;
        }
        return PERIOD_THIS_MONTH.equals(period) || PERIOD_LAST_MONTH.equals(period);
    }

    private Users findStaffToShow(Users currentUser, Integer staffId) {
        if (currentUser.getRole() != Users.Role.ADMIN) {
            return currentUser;
        }
        if (staffId == null) {
            return null;
        }
        Users staff = userRepository.findById(staffId).orElse(null);
        if (staff == null) {
            throw new AppException(ErrorCode.OVERVIEW_STAFF_NOT_FOUND);
        }
        return staff;
    }

    private void fillScope(SaleOverviewDTO dto, Users currentUser, Users staff) {
        if (staff == null) {
            dto.setAllStaff(true);
        } else {
            dto.setAllStaff(false);
            dto.setStaffId(staff.getUser_id());
            dto.setStaffName(staff.getUser_name());
        }
        if (currentUser.getRole() == Users.Role.ADMIN) {
            dto.setStaffOptions(buildStaffOptions());
        }
    }

    private LocalDate getPeriodStart(String period, LocalDate today) {
        if (PERIOD_7_DAYS.equals(period)) {
            return today.minusDays(6);
        }
        if (PERIOD_30_DAYS.equals(period)) {
            return today.minusDays(29);
        }
        if (PERIOD_ONE_YEAR.equals(period)) {
            return today.minusDays(364);
        }
        if (PERIOD_FIVE_YEARS.equals(period)) {
            return today.minusDays(1824);
        }
        if (PERIOD_THIS_MONTH.equals(period)) {
            return today.withDayOfMonth(1);
        }
        return today.withDayOfMonth(1).minusMonths(1);
    }

    private LocalDate getPeriodEnd(String period, LocalDate today) {
        if (PERIOD_LAST_MONTH.equals(period)) {
            return today.withDayOfMonth(1);
        }
        return today.plusDays(1);
    }

    private boolean isRevenueOrder(Order order) {
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            return true;
        }
        boolean payOnDelivery = order.getPaymentMethod() == Order.PaymentMethod.COD
                || order.getPaymentMethod() == Order.PaymentMethod.CASH;
        return payOnDelivery && order.getStatus() == Order.Status.DELIVERED;
    }

    private BigDecimal getOrderTotal(Order order) {
        if (order.getTotal_price() == null) {
            return BigDecimal.ZERO;
        }
        return order.getTotal_price();
    }

    private boolean isSentQuote(Quote quote) {
        Quote.Status status = quote.getStatus();
        return status == Quote.Status.SENT || status == Quote.Status.ORDERED || status == Quote.Status.EXPIRED;
    }

    private OverviewKpiDTO buildKpis(List<Order> orders, List<Quote> quotes) {
        OverviewKpiDTO kpi = new OverviewKpiDTO();
        BigDecimal revenue = BigDecimal.ZERO;
        long revenueOrders = 0;
        long ordersCreated = 0;
        long ordersDelivered = 0;
        for (Order order : orders) {
            if (order.getStatus() != Order.Status.CANCELLED) {
                ordersCreated++;
            }
            if (order.getStatus() == Order.Status.DELIVERED) {
                ordersDelivered++;
            }
            if (isRevenueOrder(order)) {
                revenue = revenue.add(getOrderTotal(order));
                revenueOrders++;
            }
        }
        kpi.setRevenue(revenue);
        kpi.setRevenueOrders(revenueOrders);
        kpi.setOrdersCreated(ordersCreated);
        kpi.setOrdersDelivered(ordersDelivered);
        if (revenueOrders > 0) {
            kpi.setAverageOrderValue(revenue.divide(BigDecimal.valueOf(revenueOrders), 0, RoundingMode.HALF_UP));
        }
        fillQuoteKpis(kpi, quotes);
        return kpi;
    }

    private void fillQuoteKpis(OverviewKpiDTO kpi, List<Quote> quotes) {
        long quotesSent = 0;
        long quotesOrdered = 0;
        for (Quote quote : quotes) {
            if (isSentQuote(quote)) {
                quotesSent++;
            }
            if (quote.getStatus() == Quote.Status.ORDERED) {
                quotesOrdered++;
            }
        }
        kpi.setQuotesSent(quotesSent);
        kpi.setQuotesOrdered(quotesOrdered);
        if (quotesSent > 0) {
            double rate = quotesOrdered * 100.0 / quotesSent;
            kpi.setConversionRate(Math.round(rate * 10) / 10.0);
        }
    }

    private List<DashboardDTO.DailyRevenue> buildRevenueByDay(List<Order> orders, LocalDate startDate, long periodDays) {
        List<DashboardDTO.DailyRevenue> result = new ArrayList<>();
        for (int i = 0; i < periodDays; i++) {
            LocalDate day = startDate.plusDays(i);
            BigDecimal revenue = BigDecimal.ZERO;
            long count = 0;
            for (Order order : orders) {
                if (isRevenueOrder(order) && order.getCreatedAt().toLocalDate().equals(day)) {
                    revenue = revenue.add(getOrderTotal(order));
                    count++;
                }
            }
            result.add(new DashboardDTO.DailyRevenue(day, revenue, count));
        }
        return result;
    }

    private Map<String, Long> buildOrdersByStatus(List<Order> orders) {
        Map<String, Long> result = new LinkedHashMap<>();
        for (Order.Status status : Order.Status.values()) {
            result.put(status.name(), 0L);
        }
        for (Order order : orders) {
            String key = order.getStatus().name();
            result.put(key, result.get(key) + 1);
        }
        return result;
    }

    private Map<String, Long> buildQuotesByStatus(List<Quote> quotes) {
        Map<String, Long> result = new LinkedHashMap<>();
        for (Quote.Status status : Quote.Status.values()) {
            result.put(status.name(), 0L);
        }
        for (Quote quote : quotes) {
            String key = quoteMapper.getShownStatus(quote).name();
            result.put(key, result.get(key) + 1);
        }
        return result;
    }

    private List<DashboardDTO.TopProduct> buildTopProducts(LocalDate startDate, LocalDate endDate, Integer staffId) {
        List<Object[]> rows = saleOverviewRepository.findTopProducts(startDate.atStartOfDay(), endDate.atStartOfDay(),
                Order.Status.CANCELLED, staffId, PageRequest.of(0, TOP_PRODUCT_LIMIT));
        List<DashboardDTO.TopProduct> result = new ArrayList<>();
        for (Object[] row : rows) {
            int id = ((Number) row[0]).intValue();
            long sold = ((Number) row[3]).longValue();
            BigDecimal revenue = new BigDecimal(row[4].toString());
            result.add(new DashboardDTO.TopProduct(id, (String) row[1], (String) row[2], sold, revenue));
        }
        return result;
    }

    private List<FollowUpQuoteDTO> buildFollowUpQuotes(Integer staffId) {
        List<Quote> quotes = saleOverviewRepository.findFollowUpQuotes(Quote.Status.SENT, LocalDateTime.now(),
                staffId, PageRequest.of(0, FOLLOW_UP_LIMIT));
        List<FollowUpQuoteDTO> result = new ArrayList<>();
        for (Quote quote : quotes) {
            result.add(saleOverviewMapper.toFollowUpQuote(quote));
        }
        return result;
    }

    private List<StaffOptionDTO> buildStaffOptions() {
        List<Users> staffList = saleOverviewRepository.findStaffForOverview(Users.Role.ADMIN, Users.Role.SALE);
        List<StaffOptionDTO> result = new ArrayList<>();
        for (Users user : staffList) {
            result.add(saleOverviewMapper.toStaffOption(user));
        }
        return result;
    }
}
