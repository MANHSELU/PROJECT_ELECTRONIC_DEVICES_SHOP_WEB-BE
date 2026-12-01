package DTO;

import java.math.BigDecimal;

public class OverviewKpiDTO {
    private BigDecimal revenue = BigDecimal.ZERO;
    private long revenueOrders;
    private long ordersCreated;
    private long ordersDelivered;
    private long quotesSent;
    private long quotesOrdered;
    private double conversionRate;
    private BigDecimal averageOrderValue = BigDecimal.ZERO;

    public OverviewKpiDTO() {
    }

    public BigDecimal getRevenue() {
        return revenue;
    }

    public void setRevenue(BigDecimal revenue) {
        this.revenue = revenue;
    }

    public long getRevenueOrders() {
        return revenueOrders;
    }

    public void setRevenueOrders(long revenueOrders) {
        this.revenueOrders = revenueOrders;
    }

    public long getOrdersCreated() {
        return ordersCreated;
    }

    public void setOrdersCreated(long ordersCreated) {
        this.ordersCreated = ordersCreated;
    }

    public long getOrdersDelivered() {
        return ordersDelivered;
    }

    public void setOrdersDelivered(long ordersDelivered) {
        this.ordersDelivered = ordersDelivered;
    }

    public long getQuotesSent() {
        return quotesSent;
    }

    public void setQuotesSent(long quotesSent) {
        this.quotesSent = quotesSent;
    }

    public long getQuotesOrdered() {
        return quotesOrdered;
    }

    public void setQuotesOrdered(long quotesOrdered) {
        this.quotesOrdered = quotesOrdered;
    }

    public double getConversionRate() {
        return conversionRate;
    }

    public void setConversionRate(double conversionRate) {
        this.conversionRate = conversionRate;
    }

    public BigDecimal getAverageOrderValue() {
        return averageOrderValue;
    }

    public void setAverageOrderValue(BigDecimal averageOrderValue) {
        this.averageOrderValue = averageOrderValue;
    }
}
