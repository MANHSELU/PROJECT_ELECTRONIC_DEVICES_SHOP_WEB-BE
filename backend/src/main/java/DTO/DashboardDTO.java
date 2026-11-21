package DTO;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class DashboardDTO {
    private List<DailyRevenue> revenueByDay;
    private Map<String, Long> ordersByStatus;
    private Totals totals;
    private List<TopProduct> topProducts;
    private List<LowStockProduct> lowStockProducts;

    public List<DailyRevenue> getRevenueByDay() { return revenueByDay; }
    public void setRevenueByDay(List<DailyRevenue> revenueByDay) { this.revenueByDay = revenueByDay; }
    public Map<String, Long> getOrdersByStatus() { return ordersByStatus; }
    public void setOrdersByStatus(Map<String, Long> ordersByStatus) { this.ordersByStatus = ordersByStatus; }
    public Totals getTotals() { return totals; }
    public void setTotals(Totals totals) { this.totals = totals; }
    public List<TopProduct> getTopProducts() { return topProducts; }
    public void setTopProducts(List<TopProduct> topProducts) { this.topProducts = topProducts; }
    public List<LowStockProduct> getLowStockProducts() { return lowStockProducts; }
    public void setLowStockProducts(List<LowStockProduct> lowStockProducts) { this.lowStockProducts = lowStockProducts; }

    public static class DailyRevenue {
        private LocalDate date;
        private BigDecimal revenue;
        private long orderCount;

        public DailyRevenue(LocalDate date, BigDecimal revenue, long orderCount) {
            this.date = date;
            this.revenue = revenue;
            this.orderCount = orderCount;
        }

        public LocalDate getDate() { return date; }
        public BigDecimal getRevenue() { return revenue; }
        public long getOrderCount() { return orderCount; }
    }

    public static class Totals {
        private BigDecimal totalRevenue;
        private long totalOrders;
        private long totalCustomers;
        private long newCustomersInRange;

        public Totals(BigDecimal totalRevenue, long totalOrders, long totalCustomers, long newCustomersInRange) {
            this.totalRevenue = totalRevenue;
            this.totalOrders = totalOrders;
            this.totalCustomers = totalCustomers;
            this.newCustomersInRange = newCustomersInRange;
        }

        public BigDecimal getTotalRevenue() { return totalRevenue; }
        public long getTotalOrders() { return totalOrders; }
        public long getTotalCustomers() { return totalCustomers; }
        public long getNewCustomersInRange() { return newCustomersInRange; }
    }

    public static class TopProduct {
        private int productId;
        private String name;
        private String sku;
        private long soldQuantity;
        private BigDecimal revenue;

        public TopProduct(int productId, String name, String sku, long soldQuantity, BigDecimal revenue) {
            this.productId = productId;
            this.name = name;
            this.sku = sku;
            this.soldQuantity = soldQuantity;
            this.revenue = revenue;
        }

        public int getProductId() { return productId; }
        public String getName() { return name; }
        public String getSku() { return sku; }
        public long getSoldQuantity() { return soldQuantity; }
        public BigDecimal getRevenue() { return revenue; }
    }

    public static class LowStockProduct {
        private int productId;
        private String name;
        private String sku;
        private int quantity;

        public LowStockProduct(int productId, String name, String sku, int quantity) {
            this.productId = productId;
            this.name = name;
            this.sku = sku;
            this.quantity = quantity;
        }

        public int getProductId() { return productId; }
        public String getName() { return name; }
        public String getSku() { return sku; }
        public int getQuantity() { return quantity; }
    }
}
