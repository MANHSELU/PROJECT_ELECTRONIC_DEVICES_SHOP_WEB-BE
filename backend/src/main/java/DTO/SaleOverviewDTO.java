package DTO;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class SaleOverviewDTO {
    private String period;
    private LocalDate fromDate;
    private LocalDate toDate;
    private LocalDate previousFromDate;
    private LocalDate previousToDate;
    private boolean allStaff;
    private Integer staffId;
    private String staffName;
    private OverviewKpiDTO kpis;
    private OverviewKpiDTO previousKpis;
    private List<DashboardDTO.DailyRevenue> revenueByDay = new ArrayList<>();
    private Map<String, Long> ordersByStatus = new LinkedHashMap<>();
    private List<DashboardDTO.TopProduct> topProducts = new ArrayList<>();
    private Map<String, Long> quotesByStatus = new LinkedHashMap<>();
    private List<FollowUpQuoteDTO> followUpQuotes = new ArrayList<>();
    private List<StaffOptionDTO> staffOptions = new ArrayList<>();

    public SaleOverviewDTO() {
    }

    public String getPeriod() {
        return period;
    }

    public void setPeriod(String period) {
        this.period = period;
    }

    public LocalDate getFromDate() {
        return fromDate;
    }

    public void setFromDate(LocalDate fromDate) {
        this.fromDate = fromDate;
    }

    public LocalDate getToDate() {
        return toDate;
    }

    public void setToDate(LocalDate toDate) {
        this.toDate = toDate;
    }

    public LocalDate getPreviousFromDate() {
        return previousFromDate;
    }

    public void setPreviousFromDate(LocalDate previousFromDate) {
        this.previousFromDate = previousFromDate;
    }

    public LocalDate getPreviousToDate() {
        return previousToDate;
    }

    public void setPreviousToDate(LocalDate previousToDate) {
        this.previousToDate = previousToDate;
    }

    public boolean isAllStaff() {
        return allStaff;
    }

    public void setAllStaff(boolean allStaff) {
        this.allStaff = allStaff;
    }

    public Integer getStaffId() {
        return staffId;
    }

    public void setStaffId(Integer staffId) {
        this.staffId = staffId;
    }

    public String getStaffName() {
        return staffName;
    }

    public void setStaffName(String staffName) {
        this.staffName = staffName;
    }

    public OverviewKpiDTO getKpis() {
        return kpis;
    }

    public void setKpis(OverviewKpiDTO kpis) {
        this.kpis = kpis;
    }

    public OverviewKpiDTO getPreviousKpis() {
        return previousKpis;
    }

    public void setPreviousKpis(OverviewKpiDTO previousKpis) {
        this.previousKpis = previousKpis;
    }

    public List<DashboardDTO.DailyRevenue> getRevenueByDay() {
        return revenueByDay;
    }

    public void setRevenueByDay(List<DashboardDTO.DailyRevenue> revenueByDay) {
        this.revenueByDay = revenueByDay;
    }

    public Map<String, Long> getOrdersByStatus() {
        return ordersByStatus;
    }

    public void setOrdersByStatus(Map<String, Long> ordersByStatus) {
        this.ordersByStatus = ordersByStatus;
    }

    public List<DashboardDTO.TopProduct> getTopProducts() {
        return topProducts;
    }

    public void setTopProducts(List<DashboardDTO.TopProduct> topProducts) {
        this.topProducts = topProducts;
    }

    public Map<String, Long> getQuotesByStatus() {
        return quotesByStatus;
    }

    public void setQuotesByStatus(Map<String, Long> quotesByStatus) {
        this.quotesByStatus = quotesByStatus;
    }

    public List<FollowUpQuoteDTO> getFollowUpQuotes() {
        return followUpQuotes;
    }

    public void setFollowUpQuotes(List<FollowUpQuoteDTO> followUpQuotes) {
        this.followUpQuotes = followUpQuotes;
    }

    public List<StaffOptionDTO> getStaffOptions() {
        return staffOptions;
    }

    public void setStaffOptions(List<StaffOptionDTO> staffOptions) {
        this.staffOptions = staffOptions;
    }
}
