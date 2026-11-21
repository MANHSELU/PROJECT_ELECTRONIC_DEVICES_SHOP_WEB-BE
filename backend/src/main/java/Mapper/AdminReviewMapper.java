package Mapper;

import DTO.AdminReviewDTO;
import Model.Reviews;
import org.springframework.stereotype.Component;

@Component
public class AdminReviewMapper {
    public AdminReviewDTO toDTO(Reviews review) {
        AdminReviewDTO dto = new AdminReviewDTO();
        dto.setReviewId(review.getReview_id());
        dto.setRating(review.getRating());
        dto.setComment(review.getComment());
        dto.setCreatedAt(review.getCreateAt());
        if (review.getProduct() != null) {
            dto.setProductId(review.getProduct().getProduct_id());
            dto.setProductName(review.getProduct().getProduct_name());
        }
        if (review.getUser() != null) {
            dto.setUserName(review.getUser().getUser_name());
            dto.setUserEmail(review.getUser().getEmail());
        }
        return dto;
    }
}
