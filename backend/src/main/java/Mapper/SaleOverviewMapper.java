package Mapper;

import DTO.FollowUpQuoteDTO;
import DTO.StaffOptionDTO;
import Model.Quote;
import Model.Users;
import org.springframework.stereotype.Component;

@Component
public class SaleOverviewMapper {

    public FollowUpQuoteDTO toFollowUpQuote(Quote quote) {
        FollowUpQuoteDTO dto = new FollowUpQuoteDTO();
        dto.setId(quote.getId());
        dto.setQuoteCode(quote.getQuoteCode());
        dto.setCustomerName(quote.getCustomerName());
        dto.setCustomerPhone(quote.getCustomerPhone());
        dto.setSubtotal(quote.getSubtotal());
        dto.setValidUntil(quote.getValidUntil());
        dto.setCreatedAt(quote.getCreatedAt());
        if (quote.getCreatedBy() != null) {
            dto.setCreatedByName(quote.getCreatedBy().getUser_name());
        }
        return dto;
    }

    public StaffOptionDTO toStaffOption(Users user) {
        StaffOptionDTO dto = new StaffOptionDTO();
        dto.setId(user.getUser_id());
        dto.setName(user.getUser_name());
        dto.setRole(user.getRole().name());
        return dto;
    }
}
