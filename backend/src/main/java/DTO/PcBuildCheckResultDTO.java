package DTO;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class PcBuildCheckResultDTO {
    private int estimatedWatt;
    private int recommendedWatt;
    private BigDecimal total = BigDecimal.ZERO;
    private List<PcBuildIssueDTO> issues = new ArrayList<>();

    public int getEstimatedWatt() {
        return estimatedWatt;
    }

    public void setEstimatedWatt(int estimatedWatt) {
        this.estimatedWatt = estimatedWatt;
    }

    public int getRecommendedWatt() {
        return recommendedWatt;
    }

    public void setRecommendedWatt(int recommendedWatt) {
        this.recommendedWatt = recommendedWatt;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public void setTotal(BigDecimal total) {
        this.total = total;
    }

    public List<PcBuildIssueDTO> getIssues() {
        return issues;
    }

    public void setIssues(List<PcBuildIssueDTO> issues) {
        this.issues = issues;
    }
}
