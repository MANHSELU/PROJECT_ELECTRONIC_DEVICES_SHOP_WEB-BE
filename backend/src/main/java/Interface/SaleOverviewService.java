package Interface;

import DTO.SaleOverviewDTO;

public interface SaleOverviewService {
    SaleOverviewDTO getOverview(String email, String period, Integer staffId);
}
